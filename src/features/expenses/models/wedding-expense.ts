import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingExpenseSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  amount: { type: Number, required: true, min: 0.01 },
  amountPaid: { type: Number, required: true, min: 0, default: 0 },
  currency: { type: String, required: true, uppercase: true, match: /^[A-Z]{3}$/ },
  category: { type: String, required: true, enum: ["Venue", "Catering", "Photography", "Floral & Decor", "Attire & Beauty", "Entertainment", "Transportation", "Accommodation", "Invitations & Stationery", "Other"] },
  vendorId: { type: Schema.Types.ObjectId, ref: "WeddingVendor" },
  paymentStatus: { type: String, required: true, enum: ["UNPAID", "PARTIALLY_PAID", "PAID"] },
  expenseDate: { type: String, required: true },
  notes: { type: String, trim: true, maxlength: 1200 },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

weddingExpenseSchema.index({ weddingId: 1, expenseDate: -1, createdAt: -1 });
weddingExpenseSchema.index({ weddingId: 1, category: 1, expenseDate: -1 });
weddingExpenseSchema.index({ weddingId: 1, vendorId: 1, expenseDate: -1 });
weddingExpenseSchema.index({ weddingId: 1, paymentStatus: 1, expenseDate: -1 });

export type WeddingExpenseRecord = InferSchemaType<typeof weddingExpenseSchema>;
export const WeddingExpense = models.WeddingExpense || model("WeddingExpense", weddingExpenseSchema);
