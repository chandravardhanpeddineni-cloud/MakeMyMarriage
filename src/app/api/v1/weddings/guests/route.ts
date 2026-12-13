import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { createWeddingGuest, getWeddingGuestWorkspace, GuestAccessError, GuestEventError } from "@/features/guests/services/guest-service";
import { weddingGuestSchema } from "@/features/guests/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view wedding guests.", 401);
  try { return NextResponse.json({ data: await getWeddingGuestWorkspace(userId) }); }
  catch (error) {
    if (error instanceof GuestAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load guests right now.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to add a guest.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingGuestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const guest = await createWeddingGuest(userId, parsed.data);
    return NextResponse.json({ data: { id: String(guest._id) } }, { status: 201 });
  } catch (error) {
    if (error instanceof GuestAccessError) return apiError("Only wedding admins and managers can add guests.", 403);
    if (error instanceof GuestEventError) return apiError("Choose events from this wedding workspace.", 400);
    return apiError("We could not add this guest right now.", 503);
  }
}
