import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingGalleryAlbumSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 600, default: "" },
  eventId: { type: Schema.Types.ObjectId, ref: "WeddingEvent" },
  sharedWithGuests: { type: Boolean, default: false, required: true },
  coverPhotoId: { type: Schema.Types.ObjectId, ref: "WeddingGalleryPhoto" },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

weddingGalleryAlbumSchema.index({ weddingId: 1, createdAt: -1 });
weddingGalleryAlbumSchema.index({ weddingId: 1, sharedWithGuests: 1, createdAt: -1 });

export type WeddingGalleryAlbumRecord = InferSchemaType<typeof weddingGalleryAlbumSchema>;
export const WeddingGalleryAlbum = models.WeddingGalleryAlbum || model("WeddingGalleryAlbum", weddingGalleryAlbumSchema);
