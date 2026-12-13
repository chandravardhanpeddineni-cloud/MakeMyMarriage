import { NextResponse } from "next/server";
import { getPublicGuestInvitation, savePublicGuestRsvp } from "@/features/guests/services/public-invitation-service";
import { publicRsvpSchema } from "@/features/guests/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ token: string }> };
const unavailableMessage = "This invitation link is unavailable. Please contact your hosts for a new link.";

export async function GET(_request: Request, context: Context) {
  const { token } = await context.params;
  try {
    const invitation = await getPublicGuestInvitation(token);
    if (!invitation) return NextResponse.json({ error: { message: unavailableMessage } }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
    return NextResponse.json({ data: { invitation } }, { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  } catch {
    return apiError("We could not load this invitation right now.", 503);
  }
}

export async function POST(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const { token } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = publicRsvpSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const result = await savePublicGuestRsvp(token, parsed.data);
    if (result.state === "UNAVAILABLE") return apiError(unavailableMessage, 404);
    if (result.state === "PARTY_SIZE_CHANGED") return apiError("The invited party size has changed. Reload this invitation and try again.", 409);
    return NextResponse.json({ data: { rsvp: result.rsvp } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return apiError("We could not save your RSVP right now. Please try again.", 503);
  }
}
