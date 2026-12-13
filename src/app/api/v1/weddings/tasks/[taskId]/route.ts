import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { deleteWeddingTask, TaskAccessError, TaskNotFoundError, TaskReferenceError, updateWeddingTask, updateWeddingTaskStatus } from "@/features/tasks/services/task-service";
import { weddingTaskSchema, weddingTaskStatusSchema } from "@/features/tasks/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ taskId: string }> };

export async function PATCH(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to update a task.", 401);
  const { taskId } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }

  try {
    if (typeof body === "object" && body !== null && Object.keys(body).length === 1 && "status" in body) {
      const parsedStatus = weddingTaskStatusSchema.safeParse(body);
      if (!parsedStatus.success) return validationError(parsedStatus.error);
      const task = await updateWeddingTaskStatus(userId, taskId, parsedStatus.data.status);
      return NextResponse.json({ data: { id: String(task._id), status: task.status } });
    }
    const parsed = weddingTaskSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);
    const task = await updateWeddingTask(userId, taskId, parsed.data);
    return NextResponse.json({ data: { id: String(task._id) } });
  } catch (error) {
    if (error instanceof TaskAccessError) return apiError("Only wedding admins and managers can edit tasks.", 403);
    if (error instanceof TaskReferenceError) return apiError(error.message, 400);
    if (error instanceof TaskNotFoundError) return apiError("This task could not be found or you cannot update its status.", 404);
    return apiError("We could not update this task right now.", 503);
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to delete a task.", 401);
  const { taskId } = await context.params;
  try {
    await deleteWeddingTask(userId, taskId);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    if (error instanceof TaskAccessError) return apiError("Only wedding admins and managers can delete tasks.", 403);
    if (error instanceof TaskNotFoundError) return apiError("This task could not be found in your wedding workspace.", 404);
    return apiError("We could not delete this task right now.", 503);
  }
}
