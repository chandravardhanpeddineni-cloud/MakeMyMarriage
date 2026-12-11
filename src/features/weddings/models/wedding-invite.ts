import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingInviteSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
    invitedByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ["ADMIN", "MANAGER"], required: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    status: { type: String, enum: ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"], default: "PENDING", required: true },
    deliveryStatus: { type: String, enum: ["PENDING", "SENT", "FAILED"], default: "PENDING", required: true },
    emailId: { type: String },
    expiresAt: { type: Date, required: true },
    acceptedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
    acceptedAt: { type: Date },
  },
  { timestamps: true },
);

weddingInviteSchema.index(
  { weddingId: 1, email: 1 },
  { unique: true, partialFilterExpression: { status: "PENDING" } },
);

export type WeddingInviteRecord = InferSchemaType<typeof weddingInviteSchema>;
export const WeddingInvite = models.WeddingInvite || model("WeddingInvite", weddingInviteSchema);
