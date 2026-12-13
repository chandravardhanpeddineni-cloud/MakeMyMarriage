import { z } from "zod";
import { localDateTimeInstant } from "@/lib/date-time";

const validTimeZone = (value: string) => {
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
};

export const weddingEventSchema = z.object({
  name: z.string().trim().min(2, "Enter an event name.").max(120),
  eventType: z.enum(["CEREMONY", "CUSTOM"]),
  date: z.iso.date(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid start time."),
  endTime: z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]).optional(),
  timeZone: z.string().refine(validTimeZone, "Choose a valid time zone."),
  venue: z.string().trim().max(160).optional().default(""),
  address: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().max(1200).optional().default(""),
  dressCode: z.string().trim().max(160).optional().default(""),
}).refine((value) => !value.endTime || value.endTime > value.startTime, {
  path: ["endTime"], message: "End time must be later than start time.",
}).superRefine((value, context) => {
  if (!localDateTimeInstant(value.date, value.startTime, value.timeZone)) {
    context.addIssue({ code: "custom", path: ["startTime"], message: "This time does not exist in the selected time zone." });
  }
  if (value.endTime && !localDateTimeInstant(value.date, value.endTime, value.timeZone)) {
    context.addIssue({ code: "custom", path: ["endTime"], message: "This time does not exist in the selected time zone." });
  }
});

export type WeddingEventInput = z.infer<typeof weddingEventSchema>;
