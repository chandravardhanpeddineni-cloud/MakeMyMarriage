import { GalleryNotFoundError, getSharedPhotoDownload } from "@/features/gallery/services/gallery-service";
import { CloudinaryRequestError, fetchGalleryImageDownload } from "@/features/gallery/services/cloudinary-service";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ token: string; photoId: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { token, photoId } = await context.params;
    const photo = await getSharedPhotoDownload(token, photoId);
    return await fetchGalleryImageDownload(photo);
  } catch (error) {
    if (error instanceof GalleryNotFoundError) return apiError("Photo not found.", 404);
    if (error instanceof CloudinaryRequestError) return apiError("We could not download this photo right now.", 503);
    return apiError("We could not download this photo right now.", 503);
  }
}
