import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    ownerUserId: { type: Schema.Types.ObjectId, required: true, ref: "User", index: true },
    weddingDate: { type: Date },
    status: { type: String, enum: ["ACTIVE", "ARCHIVED"], default: "ACTIVE", required: true },
  },
  { timestamps: true },
);

export type WeddingRecord = InferSchemaType<typeof weddingSchema>;
export const Wedding = models.Wedding || model("Wedding", weddingSchema);
