import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { GalleryAccessError, getGalleryWorkspace } from "@/features/gallery/services/gallery-service";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view the wedding gallery.", 401);
  try {
    const { origin } = new URL(request.url);
    return NextResponse.json({ data: await getGalleryWorkspace(userId, origin) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof GalleryAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load the gallery right now.", 503);
  }
}
