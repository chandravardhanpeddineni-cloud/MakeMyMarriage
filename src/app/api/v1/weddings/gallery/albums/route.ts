import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { galleryAlbumSchema } from "@/features/gallery/schemas";
import { createGalleryAlbum, GalleryAccessError, GalleryEventError, GalleryNotFoundError } from "@/features/gallery/services/gallery-service";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to create an album.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = galleryAlbumSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const id = await createGalleryAlbum(userId, parsed.data);
    return NextResponse.json({ data: { id } }, { status: 201 });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can create albums.", 403);
    if (error instanceof GalleryEventError) return apiError("Choose an active event from this wedding.", 400);
    if (error instanceof GalleryNotFoundError) return apiError("Album not found.", 404);
    return apiError("We could not create the album right now.", 503);
  }
}
