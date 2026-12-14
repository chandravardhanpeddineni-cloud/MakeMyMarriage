import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingVendor } from "@/features/vendors/models/wedding-vendor";
import { WeddingExpense } from "@/features/expenses/models/wedding-expense";
import type { WeddingExpenseInput } from "@/features/expenses/schemas";

export class ExpenseAccessError extends Error {}
export class ExpenseNotFoundError extends Error {}
export class ExpenseVendorNotFoundError extends Error {}

async function workspaceFor(userId: string, write = false) {
  await connectToDatabase();
  const member = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!member || (write && !["OWNER", "ADMIN", "MANAGER"].includes(member.role))) throw new ExpenseAccessError();
  return member.weddingId;
}

async function checkedVendorId(weddingId: Types.ObjectId, vendorId?: string) {
  if (!vendorId) return undefined;
  if (!Types.ObjectId.isValid(vendorId)) throw new ExpenseVendorNotFoundError();
  const vendor = await WeddingVendor.findOne({ _id: vendorId, weddingId }).select("_id").lean();
  if (!vendor) throw new ExpenseVendorNotFoundError();
  return vendor._id;
}

export async function listWeddingExpenses(userId: string) {
  const weddingId = await workspaceFor(userId);
  return WeddingExpense.find({ weddingId })
    .populate({ path: "vendorId", select: "name" })
    .sort({ expenseDate: -1, createdAt: -1 })
    .lean();
}

export async function createWeddingExpense(userId: string, input: WeddingExpenseInput) {
  const weddingId = await workspaceFor(userId, true);
  const vendorId = await checkedVendorId(weddingId, input.vendorId);
  return WeddingExpense.create({ ...input, vendorId, weddingId, createdByUserId: new Types.ObjectId(userId) });
}

export async function updateWeddingExpense(userId: string, expenseId: string, input: WeddingExpenseInput) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(expenseId)) throw new ExpenseNotFoundError();
  const vendorId = await checkedVendorId(weddingId, input.vendorId);
  const expenseFields: Record<string, unknown> = { ...input };
  delete expenseFields.vendorId;
  const update: { $set: Record<string, unknown>; $unset?: { vendorId: 1 } } = { $set: expenseFields };
  if (vendorId) update.$set.vendorId = vendorId;
  else update.$unset = { vendorId: 1 };
  const expense = await WeddingExpense.findOneAndUpdate({ _id: expenseId, weddingId }, update, { new: true, runValidators: true });
  if (!expense) throw new ExpenseNotFoundError();
  return expense;
}

export async function deleteWeddingExpense(userId: string, expenseId: string) {
  const weddingId = await workspaceFor(userId, true);
  if (!Types.ObjectId.isValid(expenseId)) throw new ExpenseNotFoundError();
  const result = await WeddingExpense.deleteOne({ _id: expenseId, weddingId });
  if (!result.deletedCount) throw new ExpenseNotFoundError();
}
