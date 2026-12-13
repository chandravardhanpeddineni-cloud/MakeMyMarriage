import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { galleryShareSchema } from "@/features/gallery/schemas";
import { GalleryAccessError, updateGallerySharing } from "@/features/gallery/services/gallery-service";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to manage gallery sharing.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = galleryShareSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const share = await updateGallerySharing(userId, parsed.data);
    return NextResponse.json({ data: { ...share, url: share.enabled ? `${new URL(request.url).origin}/gallery/${share.urlToken}` : "" } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Only wedding admins and managers can manage gallery sharing.", 403);
    return apiError("We could not update gallery sharing right now.", 503);
  }
}
