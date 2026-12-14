import { Types } from "mongoose";
import { WeddingWebsite } from "@/features/website/models/wedding-website";

export function weddingWebsiteSlug(name: string, weddingId: Types.ObjectId) {
  const base = name.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64).replace(/-$/g, "") || "wedding";
  return `${base}-${String(weddingId).slice(-6)}`;
}

export async function getOrCreateWeddingWebsite(weddingId: Types.ObjectId, weddingName: string) {
  const website = await WeddingWebsite.findOne({ weddingId });
  if (website) return website;
  try {
    return await WeddingWebsite.create({ weddingId, slug: weddingWebsiteSlug(weddingName, weddingId), published: false, themeKey: "CLASSIC_EDITORIAL", welcomeMessage: "", eventIds: [], livestream: { visible: false } });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      const existing = await WeddingWebsite.findOne({ weddingId });
      if (existing) return existing;
    }
    throw error;
  }
}
