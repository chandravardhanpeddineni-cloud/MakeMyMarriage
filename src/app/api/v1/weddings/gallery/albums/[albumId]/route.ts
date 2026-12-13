import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { galleryAlbumPatchSchema } from "@/features/gallery/schemas";
import { deleteGalleryAlbum, GalleryAccessError, GalleryCloudinaryError, GalleryEventError, GalleryNotFoundError, GalleryPhotoError, updateGalleryAlbum } from "@/features/gallery/services/gallery-service";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ albumId: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to edit the album.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = galleryAlbumPatchSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const { albumId } = await context.params;
    await updateGalleryAlbum(userId, albumId, parsed.data);
    return NextResponse.json({ data: { updated: true } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can edit albums.", 403);
    if (error instanceof GalleryEventError) return apiError("Choose an active event from this wedding.", 400);
    if (error instanceof GalleryPhotoError) return apiError("Choose a photo that belongs to this album as its cover.", 400);
    if (error instanceof GalleryNotFoundError) return apiError("Album not found.", 404);
    return apiError("We could not save the album right now.", 503);
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete the album.", 401);
  try {
    const { albumId } = await context.params;
    await deleteGalleryAlbum(userId, albumId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can delete albums.", 403);
    if (error instanceof GalleryNotFoundError) return apiError("Album not found.", 404);
    if (error instanceof GalleryCloudinaryError) return apiError("Cloudinary could not delete every photo. The album is still available; retry later.", 503);
    return apiError("We could not delete the album right now.", 503);
  }
}
