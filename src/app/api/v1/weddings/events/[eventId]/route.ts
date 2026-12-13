import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { EventAccessError, EventNotFoundError, permanentlyDeleteWeddingEvent, setWeddingEventArchived, updateWeddingEvent } from "@/features/events/services/event-service";
import { weddingEventSchema } from "@/features/events/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ eventId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update an event.", 401);
  const { eventId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }

  try {
    if (typeof body === "object" && body !== null && "status" in body && (body.status === "ACTIVE" || body.status === "ARCHIVED")) {
      const event = await setWeddingEventArchived(userId, eventId, body.status === "ARCHIVED");
      return NextResponse.json({ data: { event } });
    }
    const parsed = weddingEventSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);
    const event = await updateWeddingEvent(userId, eventId, parsed.data);
    return NextResponse.json({ data: { event } });
  } catch (error) {
    if (error instanceof EventAccessError) return apiError("Only wedding admins and managers can update events.", 403);
    if (error instanceof EventNotFoundError) return apiError("This event could not be found in your wedding workspace.", 404);
    return apiError("We could not update this event right now.", 503);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ eventId: string }> }) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete an event.", 401);
  const { eventId } = await context.params;
  try {
    await permanentlyDeleteWeddingEvent(userId, eventId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof EventAccessError) return apiError("Only wedding admins and managers can delete events.", 403);
    if (error instanceof EventNotFoundError) return apiError("Only archived events in your wedding workspace can be permanently deleted.", 404);
    return apiError("We could not delete this event right now.", 503);
  }
}
