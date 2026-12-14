import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingVendorSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, trim: true, maxlength: 80 },
  phone: { type: String, trim: true, maxlength: 32 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  website: { type: String, trim: true, maxlength: 300 },
  location: { type: String, trim: true, maxlength: 300 },
  googlePlaceId: { type: String, trim: true },
  notes: { type: String, trim: true, maxlength: 1200 },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

weddingVendorSchema.index({ weddingId: 1, category: 1, name: 1 });
weddingVendorSchema.index({ weddingId: 1, googlePlaceId: 1 }, { unique: true, partialFilterExpression: { googlePlaceId: { $type: "string" } } });

export type WeddingVendorRecord = InferSchemaType<typeof weddingVendorSchema>;
export const WeddingVendor = models.WeddingVendor || model("WeddingVendor", weddingVendorSchema);
