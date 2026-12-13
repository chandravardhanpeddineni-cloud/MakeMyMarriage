import { z } from "zod";

export const weddingGuestSchema = z.object({
  name: z.string().trim().min(2, "Enter the guest or family group name.").max(160),
  email: z.string().trim().toLowerCase().refine((value) => !value || z.email().safeParse(value).success, "Enter a valid email address.").optional().default(""),
  phone: z.string().trim().max(32).refine((value) => !value || /^[+()\d\s.-]+$/.test(value), "Enter a valid phone number.").optional().default(""),
  maxPartySize: z.number().int("Enter a whole number.").min(1, "Party size must be at least 1.").max(50, "Party size cannot exceed 50.").default(1),
  eventIds: z.array(z.string()).max(40).refine((values) => new Set(values).size === values.length, "An event can only be selected once.").optional().default([]),
  notes: z.string().trim().max(1200).optional().default(""),
  rsvpStatus: z.enum(["PENDING", "ACCEPTED", "DECLINED"]).default("PENDING"),
});

export const publicRsvpSchema = z.object({
  response: z.enum(["ACCEPTED", "DECLINED"]),
  partySize: z.number().int().min(1).max(50).optional(),
  message: z.string().trim().max(1000).optional().default(""),
}).superRefine((value, context) => {
  if (value.response === "ACCEPTED" && value.partySize === undefined) {
    context.addIssue({ code: "custom", path: ["partySize"], message: "Enter how many guests will attend." });
  }
  if (value.response === "DECLINED" && value.partySize !== undefined) {
    context.addIssue({ code: "custom", path: ["partySize"], message: "A headcount is not needed for a declined RSVP." });
  }
});

export type WeddingGuestInput = z.infer<typeof weddingGuestSchema>;
export type PublicRsvpInput = z.infer<typeof publicRsvpSchema>;
