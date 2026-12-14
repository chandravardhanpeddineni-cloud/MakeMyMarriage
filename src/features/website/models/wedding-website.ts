import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingWebsiteSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", unique: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  published: { type: Boolean, default: false, required: true },
  themeKey: { type: String, enum: ["CLASSIC_EDITORIAL", "CONTEMPORARY_MINIMAL", "INDIAN_CELEBRATION"], default: "CLASSIC_EDITORIAL", required: true },
  welcomeMessage: { type: String, trim: true, maxlength: 800, default: "" },
  eventIds: [{ type: Schema.Types.ObjectId, ref: "WeddingEvent" }],
  heroPhotoId: { type: Schema.Types.ObjectId, ref: "WeddingGalleryPhoto" },
  heroPhotoPosition: {
    x: { type: Number, min: 0, max: 100, default: 50 },
    y: { type: Number, min: 0, max: 100, default: 0 },
  },
  livestream: {
    title: { type: String, trim: true, maxlength: 120 },
    youtubeVideoId: { type: String, match: /^[A-Za-z0-9_-]{11}$/ },
    eventId: { type: Schema.Types.ObjectId, ref: "WeddingEvent" },
    visible: { type: Boolean, default: false, required: true },
  },
}, { timestamps: true });

export type WeddingWebsiteRecord = InferSchemaType<typeof weddingWebsiteSchema>;
export const WeddingWebsite = models.WeddingWebsite || model("WeddingWebsite", weddingWebsiteSchema);
