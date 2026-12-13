import { getSessionUserId } from "@/features/auth/session";
import { GalleryAccessError, GalleryNotFoundError, getMemberPhotoDownload } from "@/features/gallery/services/gallery-service";
import { CloudinaryRequestError, fetchGalleryImageDownload } from "@/features/gallery/services/cloudinary-service";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ photoId: string }> };

export async function GET(_request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to download this photo.", 401);
  try {
    const { photoId } = await context.params;
    const photo = await getMemberPhotoDownload(userId, photoId);
    return await fetchGalleryImageDownload(photo);
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("You do not have access to this wedding gallery.", 403);
    if (error instanceof GalleryNotFoundError) return apiError("Photo not found.", 404);
    if (error instanceof CloudinaryRequestError) return apiError("We could not download this photo right now.", 503);
    return apiError("We could not download this photo right now.", 503);
  }
}
