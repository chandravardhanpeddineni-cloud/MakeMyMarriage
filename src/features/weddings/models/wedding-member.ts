import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingMemberSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding" },
    userId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
    role: { type: String, enum: ["OWNER", "ADMIN", "MANAGER", "MEMBER"], default: "OWNER", required: true },
    joinedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

weddingMemberSchema.index({ userId: 1 }, { unique: true });
weddingMemberSchema.index({ weddingId: 1, userId: 1 }, { unique: true });

export type WeddingMemberRecord = InferSchemaType<typeof weddingMemberSchema>;
export const WeddingMember = models.WeddingMember || model("WeddingMember", weddingMemberSchema);
