import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingGalleryPhotoSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  albumId: { type: Schema.Types.ObjectId, required: true, ref: "WeddingGalleryAlbum", index: true },
  publicId: { type: String, required: true, maxlength: 350 },
  version: { type: Number, required: true },
  format: { type: String, enum: ["jpg", "jpeg", "png", "webp"], required: true },
  width: { type: Number, required: true, min: 1 },
  height: { type: Number, required: true, min: 1 },
  bytes: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
  caption: { type: String, trim: true, maxlength: 240, default: "" },
  uploadedByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

weddingGalleryPhotoSchema.index({ weddingId: 1, albumId: 1, createdAt: -1 });
weddingGalleryPhotoSchema.index({ publicId: 1 }, { unique: true });

export type WeddingGalleryPhotoRecord = InferSchemaType<typeof weddingGalleryPhotoSchema>;
export const WeddingGalleryPhoto = models.WeddingGalleryPhoto || model("WeddingGalleryPhoto", weddingGalleryPhotoSchema);
