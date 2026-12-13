import { createHmac, timingSafeEqual } from "node:crypto";
import { Types } from "mongoose";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import { WeddingGuest } from "@/features/guests/models/wedding-guest";
import type { PublicRsvpInput } from "@/features/guests/schemas";
import { connectToDatabase } from "@/lib/db/connect";
import { readServerEnv } from "@/lib/env/server";

const tokenPrefix = "public-guest-rsvp:v1:";

function invitationSigningKey() {
  const secret = readServerEnv().JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) throw new Error("JWT_SECRET must contain at least 32 bytes.");
  return secret;
}

export function createPublicInvitationToken(guestId: string) {
  const signature = createHmac("sha256", invitationSigningKey()).update(`${tokenPrefix}${guestId}`).digest("base64url");
  return `${guestId}.${signature}`;
}

function guestIdFromToken(token: string) {
  const [guestId, signature, ...extra] = token.split(".");
  if (extra.length || !Types.ObjectId.isValid(guestId) || !signature) return null;
  const expected = createHmac("sha256", invitationSigningKey()).update(`${tokenPrefix}${guestId}`).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return null; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  return new Types.ObjectId(guestId);
}

export async function getPublicGuestInvitation(token: string) {
  const guestId = guestIdFromToken(token);
  if (!guestId) return null;
  await connectToDatabase();
  const guest = await WeddingGuest.findById(guestId).lean();
  if (!guest) return null;
  const wedding = await Wedding.findOne({ _id: guest.weddingId, status: "ACTIVE" }).lean();
  if (!wedding) return null;

  const invitedEvents = guest.eventIds.length
    ? await WeddingEvent.find({ _id: { $in: guest.eventIds }, weddingId: guest.weddingId, status: "ACTIVE" }).sort({ date: 1, startTime: 1 }).lean()
    : [];

  return {
    coupleName: wedding.name,
    weddingDate: wedding.weddingDate ? wedding.weddingDate.toISOString().slice(0, 10) : "",
    weddingLocation: wedding.location?.formattedAddress ?? wedding.location?.name ?? "",
    guestName: guest.name,
    maxPartySize: guest.maxPartySize,
    events: invitedEvents.map((event) => ({
      name: event.name,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime ?? "",
      timeZone: event.timeZone,
      venue: event.venue ?? "",
      address: event.address ?? "",
    })),
    rsvp: {
      response: guest.rsvpStatus === "PENDING" ? "" : guest.rsvpStatus,
      partySize: guest.rsvpPartySize ?? null,
      message: guest.rsvpMessage ?? "",
      respondedAt: guest.rsvpRespondedAt?.toISOString() ?? "",
    },
  };
}

export async function savePublicGuestRsvp(token: string, input: PublicRsvpInput) {
  const guestId = guestIdFromToken(token);
  if (!guestId) return { state: "UNAVAILABLE" as const };
  await connectToDatabase();
  const existing = await WeddingGuest.findById(guestId).select("weddingId").lean();
  if (!existing) return { state: "UNAVAILABLE" as const };
  const activeWedding = await Wedding.exists({ _id: existing.weddingId, status: "ACTIVE" });
  if (!activeWedding) return { state: "UNAVAILABLE" as const };

  const partySize = input.response === "ACCEPTED" ? input.partySize : undefined;
  const guest = await WeddingGuest.findOneAndUpdate({
    _id: guestId,
    weddingId: existing.weddingId,
    maxPartySize: { $gte: partySize ?? 1 },
  }, {
    $set: {
      rsvpStatus: input.response,
      rsvpPartySize: partySize ?? null,
      rsvpMessage: input.message,
      rsvpRespondedAt: new Date(),
    },
  }, { new: true, runValidators: true }).select("maxPartySize rsvpPartySize").lean();

  if (!guest) return { state: "PARTY_SIZE_CHANGED" as const };
  return { state: "SAVED" as const, rsvp: { response: input.response, partySize: guest.rsvpPartySize ?? null, message: input.message } };
}
