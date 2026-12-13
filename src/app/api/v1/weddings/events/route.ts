import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { EventAccessError, createWeddingEvent, listWeddingEvents } from "@/features/events/services/event-service";
import { weddingEventSchema } from "@/features/events/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view wedding events.", 401);
  try {
    const view = new URL(request.url).searchParams.get("view") === "archived" ? "ARCHIVED" : "ACTIVE";
    const events = await listWeddingEvents(userId, view);
    return NextResponse.json({ data: { events } });
  } catch (error) {
    if (error instanceof EventAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load wedding events right now.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to create an event.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingEventSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const event = await createWeddingEvent(userId, parsed.data);
    return NextResponse.json({ data: { event } }, { status: 201 });
  } catch (error) {
    if (error instanceof EventAccessError) return apiError("Only wedding admins and managers can create events.", 403);
    return apiError("We could not create this event right now.", 503);
  }
}
