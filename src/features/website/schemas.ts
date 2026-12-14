import { z } from "zod";

export const websiteThemes = ["CLASSIC_EDITORIAL", "CONTEMPORARY_MINIMAL", "INDIAN_CELEBRATION"] as const;

export const weddingWebsiteSchema = z.object({
  themeKey: z.enum(websiteThemes),
  welcomeMessage: z.string().trim().max(800, "Welcome message must be 800 characters or fewer."),
  eventIds: z.array(z.string().regex(/^[a-f\d]{24}$/i, "Choose a valid wedding event.")).max(50).refine((ids) => new Set(ids).size === ids.length, "An event can only be selected once."),
  heroPhotoId: z.union([z.literal(""), z.string().regex(/^[a-f\d]{24}$/i, "Choose a photo from your wedding gallery.")]),
  heroPhotoPosition: z.object({ x: z.number().int().min(0).max(100), y: z.number().int().min(0).max(100) }),
  published: z.boolean(),
});

export type WeddingWebsiteInput = z.infer<typeof weddingWebsiteSchema>;
