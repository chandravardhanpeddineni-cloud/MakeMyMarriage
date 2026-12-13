import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { galleryPhotoSchema } from "@/features/gallery/schemas";
import { finalizeGalleryPhoto, GalleryAccessError, GalleryCloudinaryError, GalleryNotFoundError, GalleryPhotoError } from "@/features/gallery/services/gallery-service";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to save the photo.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = galleryPhotoSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const id = await finalizeGalleryPhoto(userId, parsed.data);
    return NextResponse.json({ data: { id } }, { status: 201 });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can upload photos.", 403);
    if (error instanceof GalleryNotFoundError) return apiError("Album not found.", 404);
    if (error instanceof GalleryPhotoError) return apiError("This file is not a supported image or is larger than 10 MB.", 400);
    if (error instanceof GalleryCloudinaryError) return apiError("Cloudinary could not confirm the upload. Check your server credentials and try again.", 503);
    return apiError("We could not save this photo right now.", 503);
  }
}
