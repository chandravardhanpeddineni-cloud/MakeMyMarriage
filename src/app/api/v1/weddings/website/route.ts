import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSessionUserId } from "@/features/auth/session";
import { getWorkspaceWebsite, saveWorkspaceWebsite, WeddingWebsiteAccessError, WeddingWebsiteEventError, WeddingWebsitePhotoError } from "@/features/website/services/website-service";
import { weddingWebsiteSchema } from "@/features/website/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view your wedding website settings.", 401);
  try {
    return NextResponse.json({ data: await getWorkspaceWebsite(userId) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof WeddingWebsiteAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load wedding website settings right now.", 503);
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update your wedding website.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingWebsiteSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const data = await saveWorkspaceWebsite(userId, parsed.data);
    revalidatePath(`/w/${data.slug}`);
    return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof WeddingWebsiteAccessError) return apiError("Only wedding admins and managers can edit or publish the website.", 403);
    if (error instanceof WeddingWebsiteEventError) return apiError("Choose active events from your wedding workspace.", 400);
    if (error instanceof WeddingWebsitePhotoError) return apiError("Choose a photo from your wedding gallery.", 400);
    return apiError("We could not save your wedding website right now.", 503);
  }
}
