import { z } from "zod";

export const weddingTaskSchema = z.object({
  title: z.string().trim().min(2, "Enter a task title.").max(160),
  description: z.string().trim().max(1600).optional().default(""),
  assignedToUserId: z.string().optional().default(""),
  eventId: z.string().optional().default(""),
  dueDate: z.union([z.literal(""), z.iso.date()]).optional().default(""),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]),
});

export const weddingTaskStatusSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]),
});

export type WeddingTaskInput = z.infer<typeof weddingTaskSchema>;
