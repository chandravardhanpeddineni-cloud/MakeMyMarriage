import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import type { WeddingEventInput } from "@/features/events/schemas";

export class EventAccessError extends Error {}
export class EventNotFoundError extends Error {}

async function workspaceFor(userId: string, write = false) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || (write && !["OWNER", "ADMIN", "MANAGER"].includes(member.role))) throw new EventAccessError();
  return member.weddingId;
}

export async function listWeddingEvents(userId: string, view: "ACTIVE" | "ARCHIVED" = "ACTIVE") {
  const weddingId = await workspaceFor(userId);
  return WeddingEvent.find({ weddingId, status: view }).sort({ date: 1, startTime: 1 }).lean();
}

export async function createWeddingEvent(userId: string, input: WeddingEventInput) {
  const weddingId = await workspaceFor(userId, true);
  return WeddingEvent.create({ ...input, weddingId, createdByUserId: new Types.ObjectId(userId) });
}

export async function updateWeddingEvent(userId: string, eventId: string, input: WeddingEventInput) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(eventId)) throw new EventNotFoundError();
  const event = await WeddingEvent.findOneAndUpdate({ _id: eventId, weddingId }, input, { new: true, runValidators: true });
  if (!event) throw new EventNotFoundError();
  return event;
}

export async function setWeddingEventArchived(userId: string, eventId: string, archived: boolean) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(eventId)) throw new EventNotFoundError();
  const event = await WeddingEvent.findOneAndUpdate({ _id: eventId, weddingId }, { status: archived ? "ARCHIVED" : "ACTIVE" }, { new: true });
  if (!event) throw new EventNotFoundError();
  return event;
}

export async function permanentlyDeleteWeddingEvent(userId: string, eventId: string) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(eventId)) throw new EventNotFoundError();
  const result = await WeddingEvent.deleteOne({ _id: eventId, weddingId, status: "ARCHIVED" });
  if (!result.deletedCount) throw new EventNotFoundError();
}
