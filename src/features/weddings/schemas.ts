import { z } from "zod";

export const weddingCreateSchema = z.object({
  name: z.string().trim().min(2, "Enter both names or a wedding workspace name.").max(120),
  weddingDate: z.union([z.literal(""), z.iso.date()]).optional(),
  location: z.union([z.literal(""), z.string().trim().max(160, "Location must be 160 characters or fewer.")]).optional(),
});

export const weddingInviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  role: z.enum(["ADMIN", "MANAGER"]),
});

export const weddingMemberRoleSchema = z.object({
  role: z.enum(["ADMIN", "MANAGER"]),
});

export type WeddingCreateInput = z.infer<typeof weddingCreateSchema>;
export type WeddingInviteInput = z.infer<typeof weddingInviteSchema>;
export type WeddingMemberRoleInput = z.infer<typeof weddingMemberRoleSchema>;
