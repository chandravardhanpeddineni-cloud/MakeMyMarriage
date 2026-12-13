import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/features/auth/models/user";
import { WeddingEvent } from "@/features/events/models/wedding-event";
import { WeddingMember } from "@/features/weddings/models/wedding-member";
import { WeddingTask } from "@/features/tasks/models/wedding-task";
import type { WeddingTaskInput } from "@/features/tasks/schemas";

export class TaskAccessError extends Error {}
export class TaskNotFoundError extends Error {}
export class TaskReferenceError extends Error {}

const canManage = (role: string) => ["OWNER", "ADMIN", "MANAGER"].includes(role);

async function currentMembership(userId: string) {
  await connectToDatabase();
  const membership = await WeddingMember.findOne({ userId: new Types.ObjectId(userId) }).lean();
  if (!membership) throw new TaskAccessError();
  return membership;
}

async function assertReferences(weddingId: Types.ObjectId, input: WeddingTaskInput, existingEventId?: Types.ObjectId) {
  if (input.assignedToUserId) {
    if (!Types.ObjectId.isValid(input.assignedToUserId) || !(await WeddingMember.exists({ weddingId, userId: input.assignedToUserId }))) {
      throw new TaskReferenceError("Choose a member of this wedding workspace.");
    }
  }
  if (input.eventId) {
    if (!Types.ObjectId.isValid(input.eventId)) throw new TaskReferenceError("Choose an active event from this wedding workspace.");
    const isExistingLinkedEvent = existingEventId?.toString() === input.eventId;
    const eventFilter = { _id: input.eventId, weddingId, ...(!isExistingLinkedEvent ? { status: "ACTIVE" } : {}) };
    if (!(await WeddingEvent.exists(eventFilter))) {
      throw new TaskReferenceError("Choose an active event from this wedding workspace.");
    }
  }
}

export async function getWeddingTaskWorkspace(userId: string) {
  const membership = await currentMembership(userId);
  const [tasks, members, events] = await Promise.all([
    WeddingTask.find({ weddingId: membership.weddingId }).sort({ dueDate: 1, createdAt: -1 }).lean(),
    WeddingMember.find({ weddingId: membership.weddingId }).lean(),
    WeddingEvent.find({ weddingId: membership.weddingId }).sort({ date: 1, startTime: 1 }).lean(),
  ]);
  const users = await User.find({ _id: { $in: members.map((member) => member.userId) } }).select("firstName lastName email").lean();
  const userById = new Map(users.map((user) => [String(user._id), user]));
  const eventById = new Map(events.map((event) => [String(event._id), event]));
  return {
    currentUserId: userId,
    role: membership.role,
    members: members.map((member) => {
      const user = userById.get(String(member.userId));
      return { id: String(member.userId), name: user ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}` : "Workspace member", email: user?.email ?? "", role: member.role };
    }),
    events: events.filter((event) => event.status === "ACTIVE").map((event) => ({ id: String(event._id), name: event.name, date: event.date })),
    eventFilters: events.map((event) => ({ id: String(event._id), name: event.name, date: event.date, archived: event.status === "ARCHIVED" })),
    tasks: tasks.map((task) => {
      const assignee = task.assignedToUserId ? userById.get(String(task.assignedToUserId)) : undefined;
      const linkedEvent = task.eventId ? eventById.get(String(task.eventId)) : undefined;
      return {
        id: String(task._id), title: task.title, description: task.description ?? "", status: task.status, priority: task.priority,
        dueDate: task.dueDate ?? "", assignedToUserId: task.assignedToUserId ? String(task.assignedToUserId) : "",
        assigneeName: assignee ? `${assignee.firstName}${assignee.lastName ? ` ${assignee.lastName}` : ""}` : "",
        eventId: task.eventId ? String(task.eventId) : "", eventName: linkedEvent?.name ?? "General",
        createdByUserId: String(task.createdByUserId), completedAt: task.completedAt?.toISOString() ?? "",
      };
    }),
  };
}

export async function listWeddingTasks(userId: string) {
  const workspace = await getWeddingTaskWorkspace(userId);
  return workspace.tasks;
}

export async function createWeddingTask(userId: string, input: WeddingTaskInput) {
  const membership = await currentMembership(userId);
  if (!canManage(membership.role)) throw new TaskAccessError();
  await assertReferences(membership.weddingId, input);
  const task = new WeddingTask({
    weddingId: membership.weddingId, title: input.title, description: input.description,
    status: input.status, priority: input.priority, createdByUserId: new Types.ObjectId(userId),
    ...(input.dueDate ? { dueDate: input.dueDate } : {}),
    ...(input.assignedToUserId ? { assignedToUserId: new Types.ObjectId(input.assignedToUserId) } : {}),
    ...(input.eventId ? { eventId: new Types.ObjectId(input.eventId) } : {}),
    ...(input.status === "COMPLETED" ? { completedAt: new Date() } : {}),
  });
  return task.save();
}

export async function updateWeddingTask(userId: string, taskId: string, input: WeddingTaskInput) {
  const membership = await currentMembership(userId);
  if (!canManage(membership.role)) throw new TaskAccessError();
  if (!Types.ObjectId.isValid(taskId)) throw new TaskNotFoundError();
  const existingTask = await WeddingTask.findOne({ _id: taskId, weddingId: membership.weddingId }).select("eventId").lean();
  if (!existingTask) throw new TaskNotFoundError();
  await assertReferences(membership.weddingId, input, existingTask.eventId);
  const set: Record<string, unknown> = {
    title: input.title, description: input.description, status: input.status, priority: input.priority,
    completedAt: input.status === "COMPLETED" ? new Date() : null,
    dueDate: input.dueDate || null,
    assignedToUserId: input.assignedToUserId ? new Types.ObjectId(input.assignedToUserId) : null,
    eventId: input.eventId ? new Types.ObjectId(input.eventId) : null,
  };
  const task = await WeddingTask.findOneAndUpdate({ _id: taskId, weddingId: membership.weddingId }, { $set: set }, { new: true, runValidators: true });
  if (!task) throw new TaskNotFoundError();
  return task;
}

export async function updateWeddingTaskStatus(userId: string, taskId: string, status: WeddingTaskInput["status"]) {
  const membership = await currentMembership(userId);
  if (!Types.ObjectId.isValid(taskId)) throw new TaskNotFoundError();
  const scope = { _id: taskId, weddingId: membership.weddingId, ...(!canManage(membership.role) ? { assignedToUserId: new Types.ObjectId(userId) } : {}) };
  const task = await WeddingTask.findOneAndUpdate(scope, {
    $set: { status, completedAt: status === "COMPLETED" ? new Date() : null },
  }, { new: true, runValidators: true });
  if (!task) throw new TaskNotFoundError();
  return task;
}

export async function deleteWeddingTask(userId: string, taskId: string) {
  const membership = await currentMembership(userId);
  if (!canManage(membership.role)) throw new TaskAccessError();
  if (!Types.ObjectId.isValid(taskId)) throw new TaskNotFoundError();
  const result = await WeddingTask.deleteOne({ _id: taskId, weddingId: membership.weddingId });
  if (!result.deletedCount) throw new TaskNotFoundError();
}
