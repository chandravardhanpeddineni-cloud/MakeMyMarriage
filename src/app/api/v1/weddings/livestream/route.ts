import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { getWorkspaceLivestream, LivestreamAccessError, LivestreamEventNotFoundError, saveWorkspaceLivestream } from "@/features/livestream/services/livestream-service";
import { livestreamSchema } from "@/features/livestream/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view livestream settings.", 401);
  try {
    const livestream = await getWorkspaceLivestream(userId);
    return NextResponse.json({ data: livestream });
  } catch (error) {
    if (error instanceof LivestreamAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load livestream settings right now.", 503);
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update livestream settings.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = livestreamSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const livestream = await saveWorkspaceLivestream(userId, parsed.data);
    return NextResponse.json({ data: livestream });
  } catch (error) {
    if (error instanceof LivestreamAccessError) return apiError("Only wedding admins and managers can update livestream settings.", 403);
    if (error instanceof LivestreamEventNotFoundError) return apiError("Choose an active event from your wedding workspace.", 400);
    return apiError("We could not save livestream settings right now.", 503);
  }
}
