import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { createWeddingTask, getWeddingTaskWorkspace, TaskAccessError, TaskReferenceError } from "@/features/tasks/services/task-service";
import { weddingTaskSchema } from "@/features/tasks/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to view wedding tasks.", 401);
  try { return NextResponse.json({ data: await getWeddingTaskWorkspace(userId) }); }
  catch (error) {
    if (error instanceof TaskAccessError) return apiError("Your wedding workspace could not be found.", 404);
    return apiError("We could not load wedding tasks right now.", 503);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to create a task.", 401);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Request body must be valid JSON.", 400); }
  const parsed = weddingTaskSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const task = await createWeddingTask(userId, parsed.data);
    return NextResponse.json({ data: { id: String(task._id) } }, { status: 201 });
  } catch (error) {
    if (error instanceof TaskAccessError) return apiError("Only wedding admins and managers can create tasks.", 403);
    if (error instanceof TaskReferenceError) return apiError(error.message, 400);
    return apiError("We could not create this task right now.", 503);
  }
}
