import { z } from "zod";

export const weddingCreateSchema = z.object({
  name: z.string().trim().min(2, "Enter both names or a wedding workspace name.").max(120),
  weddingDate: z.union([z.literal(""), z.iso.date()]).optional(),
  location: z.union([z.literal(""), z.string().trim().max(160, "Location must be 160 characters or fewer.")]).optional(),
});

export type WeddingCreateInput = z.infer<typeof weddingCreateSchema>;
