import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { galleryPhotoCaptionSchema } from "@/features/gallery/schemas";
import { deleteGalleryPhoto, GalleryAccessError, GalleryCloudinaryError, GalleryNotFoundError, updateGalleryPhotoCaption } from "@/features/gallery/services/gallery-service";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ photoId: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to edit this photo.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = galleryPhotoCaptionSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const { photoId } = await context.params;
    return NextResponse.json({ data: { photo: await updateGalleryPhotoCaption(userId, photoId, parsed.data.caption) } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can edit photo captions.", 403);
    if (error instanceof GalleryNotFoundError) return apiError("Photo not found.", 404);
    return apiError("We could not update the caption right now.", 503);
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete this photo.", 401);
  try {
    const { photoId } = await context.params;
    await deleteGalleryPhoto(userId, photoId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can delete photos.", 403);
    if (error instanceof GalleryNotFoundError) return apiError("Photo not found.", 404);
    if (error instanceof GalleryCloudinaryError) return apiError("Cloudinary could not delete this photo. It is still in the gallery; retry later.", 503);
    return apiError("We could not delete this photo right now.", 503);
  }
}
