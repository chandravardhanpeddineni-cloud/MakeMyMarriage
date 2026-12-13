import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingGuest } from "@/features/guests/models/wedding-guest";
import type { WeddingGuestInput } from "@/features/guests/schemas";

export class GuestAccessError extends Error {}
export class GuestNotFoundError extends Error {}
export class GuestEventError extends Error {}
export class GuestPartySizeError extends Error {}

const canManage = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);

async function membershipFor(userId: string) {
  await connectToDatabase();
  const membership = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!membership) throw new GuestAccessError();
  return membership;
}

async function verifyEvents(weddingId: Types.ObjectId, eventIds: string[]) {
  if (!eventIds.length) return;
  if (eventIds.some((id) => !Types.ObjectId.isValid(id))) throw new GuestEventError();
  const found = await WeddingEvent.countDocuments({ _id: { $in: eventIds }, weddingId });
  if (found !== new Set(eventIds).size) throw new GuestEventError();
}

export async function getWeddingGuestWorkspace(userId: string) {
  const membership = await membershipFor(userId);
  const [guests, events] = await Promise.all([
    WeddingGuest.find({ weddingId: membership.weddingId }).sort({ name: 1 }).lean(),
    WeddingEvent.find({ weddingId: membership.weddingId }).sort({ date: 1, startTime: 1 }).lean(),
  ]);
  const eventById = new Map(events.map((event) => [String(event._id), event]));
  return {
    role: membership.role,
    events: events.map((event) => ({ id: String(event._id), name: event.name, date: event.date, archived: event.status === "ARCHIVED" })),
    guests: guests.map((guest) => ({
      id: String(guest._id), name: guest.name, email: guest.email ?? "", phone: guest.phone ?? "",
      maxPartySize: guest.maxPartySize, eventIds: guest.eventIds.map(String),
      eventNames: guest.eventIds.map((id: Types.ObjectId) => eventById.get(String(id))?.name).filter((name: string | undefined): name is string => Boolean(name)),
      notes: guest.notes ?? "", rsvpStatus: guest.rsvpStatus,
      rsvpPartySize: guest.rsvpPartySize ?? null, rsvpMessage: guest.rsvpMessage ?? "",
      rsvpRespondedAt: guest.rsvpRespondedAt?.toISOString() ?? "",
    })),
  };
}

export async function createWeddingGuest(userId: string, input: WeddingGuestInput) {
  const membership = await membershipFor(userId);
  if (!canManage(membership.role)) throw new GuestAccessError();
  await verifyEvents(membership.weddingId, input.eventIds);
  const guest = new WeddingGuest({
    weddingId: membership.weddingId, name: input.name, maxPartySize: input.maxPartySize,
    eventIds: input.eventIds.map((id) => new Types.ObjectId(id)), notes: input.notes,
    rsvpStatus: input.rsvpStatus, createdByUserId: new Types.ObjectId(userId),
    ...(input.email ? { email: input.email } : {}), ...(input.phone ? { phone: input.phone } : {}),
  });
  return guest.save();
}

export async function updateWeddingGuest(userId: string, guestId: string, input: WeddingGuestInput) {
  const membership = await membershipFor(userId);
  if (!canManage(membership.role)) throw new GuestAccessError();
  if (!Types.ObjectId.isValid(guestId)) throw new GuestNotFoundError();
  await verifyEvents(membership.weddingId, input.eventIds);
  const currentGuest = await WeddingGuest.findOne({ _id: guestId, weddingId: membership.weddingId }).select("rsvpStatus rsvpPartySize").lean();
  if (!currentGuest) throw new GuestNotFoundError();
  if (input.rsvpStatus === "ACCEPTED" && currentGuest.rsvpStatus === "ACCEPTED" && currentGuest.rsvpPartySize && currentGuest.rsvpPartySize > input.maxPartySize) {
    throw new GuestPartySizeError();
  }
  const update: Record<string, unknown> = {
    name: input.name, email: input.email || null, phone: input.phone || null,
    maxPartySize: input.maxPartySize, eventIds: input.eventIds.map((id) => new Types.ObjectId(id)),
    notes: input.notes, rsvpStatus: input.rsvpStatus,
  };
  if (input.rsvpStatus !== "ACCEPTED" && input.rsvpStatus !== currentGuest.rsvpStatus) {
    update.rsvpPartySize = null;
    update.rsvpMessage = "";
    update.rsvpRespondedAt = null;
  }
  const safeFilter = input.rsvpStatus === "ACCEPTED" ? {
    _id: guestId, weddingId: membership.weddingId,
    $or: [{ rsvpStatus: { $ne: "ACCEPTED" } }, { rsvpPartySize: { $lte: input.maxPartySize } }],
  } : { _id: guestId, weddingId: membership.weddingId };
  const guest = await WeddingGuest.findOneAndUpdate(safeFilter, {
    $set: update,
  }, { new: true, runValidators: true });
  if (!guest) throw new GuestPartySizeError();
  return guest;
}

export async function deleteWeddingGuest(userId: string, guestId: string) {
  const membership = await membershipFor(userId);
  if (!canManage(membership.role)) throw new GuestAccessError();
  if (!Types.ObjectId.isValid(guestId)) throw new GuestNotFoundError();
  const result = await WeddingGuest.deleteOne({ _id: guestId, weddingId: membership.weddingId });
  if (!result.deletedCount) throw new GuestNotFoundError();
}

export async function createGuestInvitationToken(userId: string, guestId: string) {
  const membership = await membershipFor(userId);
  if (!canManage(membership.role)) throw new GuestAccessError();
  if (!Types.ObjectId.isValid(guestId)) throw new GuestNotFoundError();
  const guest = await WeddingGuest.exists({ _id: guestId, weddingId: membership.weddingId });
  if (!guest) throw new GuestNotFoundError();
  const { createPublicInvitationToken } = await import("@/features/guests/services/public-invitation-service");
  return createPublicInvitationToken(guestId);
}
