import { z } from "zod";

export const weddingCreateSchema = z.object({
  name: z.string().trim().min(2, "Enter both names or a wedding workspace name.").max(120),
  weddingDate: z.union([z.literal(""), z.iso.date()]).optional(),
});

export type WeddingCreateInput = z.infer<typeof weddingCreateSchema>;
