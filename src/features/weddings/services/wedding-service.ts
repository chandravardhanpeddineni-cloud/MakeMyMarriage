import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Wedding } from "@/features/weddings/models/wedding";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import type { WeddingCreateInput } from "@/features/weddings/schemas";

export class WorkspaceAlreadyExistsError extends Error {}
export class WorkspaceNotFoundError extends Error {}

export async function createWeddingWorkspace(userId: string, input: WeddingCreateInput) {
  await connectToDatabase();
  const ownerId = new Types.ObjectId(userId);
  if (await WeddingMember.exists({ userId: ownerId })) throw new WorkspaceAlreadyExistsError();

  const session = await Wedding.startSession();
  const wedding = new Wedding({
    name: input.name,
    ownerUserId: ownerId,
    ...(input.weddingDate ? { weddingDate: new Date(`${input.weddingDate}T12:00:00.000Z`) } : {}),
    ...(input.location ? { location: { name: input.location, formattedAddress: input.location } } : {}),
  });
  const membership = new WeddingMember({ weddingId: wedding._id, userId: ownerId, role: "OWNER" });

  try {
    await session.withTransaction(async () => {
      await wedding.save({ session });
      await membership.save({ session });
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new WorkspaceAlreadyExistsError();
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function updateWeddingWorkspace(userId: string, input: WeddingCreateInput) {
  await connectToDatabase();
  const ownerId = new Types.ObjectId(userId);
  const membership = await WeddingMember.findOne({ userId: ownerId }).lean();
  if (!membership || membership.role !== "OWNER") throw new WorkspaceNotFoundError();

  const wedding = await Wedding.findOne({ _id: membership.weddingId, ownerUserId: ownerId });
  if (!wedding) throw new WorkspaceNotFoundError();

  wedding.name = input.name;
  wedding.weddingDate = input.weddingDate
    ? new Date(`${input.weddingDate}T12:00:00.000Z`)
    : undefined;
  wedding.set(
    "location",
    input.location
      ? { name: input.location, formattedAddress: input.location }
      : undefined,
  );
  await wedding.save();
}
