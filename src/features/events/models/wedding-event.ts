import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingEventSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  eventType: { type: String, required: true, enum: ["CEREMONY", "CUSTOM"] },
  date: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String },
  timeZone: { type: String, required: true, default: "Asia/Kolkata" },
  venue: { type: String, trim: true, maxlength: 160 },
  address: { type: String, trim: true, maxlength: 300 },
  description: { type: String, trim: true, maxlength: 1200 },
  dressCode: { type: String, trim: true, maxlength: 160 },
  status: { type: String, enum: ["ACTIVE", "ARCHIVED"], default: "ACTIVE", required: true },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

weddingEventSchema.index({ weddingId: 1, date: 1, startTime: 1 });

export type WeddingEventRecord = InferSchemaType<typeof weddingEventSchema>;
export const WeddingEvent = models.WeddingEvent || model("WeddingEvent", weddingEventSchema);
