import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { createGuestInvitationToken, GuestAccessError, GuestNotFoundError } from "@/features/guests/services/guest-service";
import { apiError, isSameOriginRequest } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ guestId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to copy an invitation link.", 401);
  const { guestId } = await context.params;
  try {
    const token = await createGuestInvitationToken(userId, guestId);
    return NextResponse.json({ data: { token } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof GuestAccessError) return apiError("Only wedding admins and managers can copy guest invitation links.", 403);
    if (error instanceof GuestNotFoundError) return apiError("This guest could not be found in your wedding workspace.", 404);
    return apiError("We could not create this invitation link right now.", 503);
  }
}
