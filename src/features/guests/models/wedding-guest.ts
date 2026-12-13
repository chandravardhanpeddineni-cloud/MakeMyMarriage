import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingGuestSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 32 },
  maxPartySize: { type: Number, required: true, min: 1, max: 50, default: 1 },
  eventIds: [{ type: Schema.Types.ObjectId, ref: "WeddingEvent" }],
  notes: { type: String, trim: true, maxlength: 1200 },
  rsvpStatus: { type: String, enum: ["PENDING", "ACCEPTED", "DECLINED"], default: "PENDING", required: true },
  rsvpPartySize: { type: Number, min: 1, max: 50 },
  rsvpMessage: { type: String, trim: true, maxlength: 1000 },
  rsvpRespondedAt: { type: Date },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

weddingGuestSchema.index({ weddingId: 1, rsvpStatus: 1 });
weddingGuestSchema.index({ weddingId: 1, eventIds: 1 });
weddingGuestSchema.index({ weddingId: 1, name: 1 });

export type WeddingGuestRecord = InferSchemaType<typeof weddingGuestSchema>;
export const WeddingGuest = models.WeddingGuest || model("WeddingGuest", weddingGuestSchema);
