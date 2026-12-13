import { Schema, model, models, type InferSchemaType } from "mongoose";

const weddingTaskSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, ref: "Wedding", index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 1600 },
  status: { type: String, enum: ["TODO", "IN_PROGRESS", "COMPLETED"], default: "TODO", required: true },
  priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM", required: true },
  dueDate: { type: String },
  assignedToUserId: { type: Schema.Types.ObjectId, ref: "User" },
  eventId: { type: Schema.Types.ObjectId, ref: "WeddingEvent" },
  createdByUserId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
  completedAt: { type: Date },
}, { timestamps: true });

weddingTaskSchema.index({ weddingId: 1, status: 1, dueDate: 1 });
weddingTaskSchema.index({ weddingId: 1, assignedToUserId: 1, status: 1 });

export type WeddingTaskRecord = InferSchemaType<typeof weddingTaskSchema>;
export const WeddingTask = models.WeddingTask || model("WeddingTask", weddingTaskSchema);
