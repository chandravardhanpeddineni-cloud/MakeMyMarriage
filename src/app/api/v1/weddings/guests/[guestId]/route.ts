import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { deleteWeddingGuest, GuestAccessError, GuestEventError, GuestNotFoundError, GuestPartySizeError, updateWeddingGuest } from "@/features/guests/services/guest-service";
import { weddingGuestSchema } from "@/features/guests/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ guestId: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update a guest.", 401);
  const { guestId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingGuestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const guest = await updateWeddingGuest(userId, guestId, parsed.data);
    return NextResponse.json({ data: { id: String(guest._id) } });
  } catch (error) {
    if (error instanceof GuestAccessError) return apiError("Only wedding admins and managers can edit guests.", 403);
    if (error instanceof GuestEventError) return apiError("Choose events from this wedding workspace.", 400);
    if (error instanceof GuestNotFoundError) return apiError("This guest could not be found in your wedding workspace.", 404);
    if (error instanceof GuestPartySizeError) return apiError("Maximum party size cannot be lower than the confirmed RSVP headcount.", 409);
    return apiError("We could not update this guest right now.", 503);
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete a guest.", 401);
  const { guestId } = await context.params;
  try {
    await deleteWeddingGuest(userId, guestId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof GuestAccessError) return apiError("Only wedding admins and managers can delete guests.", 403);
    if (error instanceof GuestNotFoundError) return apiError("This guest could not be found in your wedding workspace.", 404);
    return apiError("We could not delete this guest right now.", 503);
  }
}
