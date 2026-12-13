import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { galleryUploadSignatureSchema } from "@/features/gallery/schemas";
import { GalleryAccessError, GalleryCloudinaryError, GalleryNotFoundError, getGalleryUploadAuthorization } from "@/features/gallery/services/gallery-service";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to upload photos.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = galleryUploadSignatureSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    return NextResponse.json({ data: await getGalleryUploadAuthorization(userId, parsed.data.albumId) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can upload photos.", 403);
    if (error instanceof GalleryNotFoundError) return apiError("Album not found.", 404);
    if (error instanceof GalleryCloudinaryError) return apiError("Cloudinary is not configured on the server.", 503);
    return apiError("We could not prepare the photo upload right now.", 503);
  }
}
