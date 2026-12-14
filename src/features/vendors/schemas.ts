import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");
const optionalEmail = z.union([z.literal(""), z.email().max(254)]).optional().default("");
const optionalWebsite = z.union([z.literal(""), z.url().max(300).refine((value) => /^https?:\/\//i.test(value), "Website must start with http:// or https://.")]).optional().default("");

export const weddingVendorSchema = z.object({
  name: z.string().trim().min(2, "Enter a vendor name.").max(120),
  category: optionalText(80),
  phone: optionalText(32),
  email: optionalEmail,
  website: optionalWebsite,
  location: optionalText(300),
  googlePlaceId: z.string().trim().max(300).optional().transform((value) => value || undefined),
  notes: optionalText(1200),
});

export const vendorSearchSchema = z.object({ query: z.string().trim().min(2).max(160) });
export type WeddingVendorInput = z.infer<typeof weddingVendorSchema>;
