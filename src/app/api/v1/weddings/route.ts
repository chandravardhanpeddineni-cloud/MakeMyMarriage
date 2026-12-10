import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { WorkspaceAlreadyExistsError, createWeddingWorkspace } from "@/features/weddings/services/wedding-service";
import { weddingCreateSchema } from "@/features/weddings/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);

  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to create your wedding workspace.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Request body must be valid JSON.", 400);
  }

  const parsed = weddingCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    await createWeddingWorkspace(userId, parsed.data);
    return NextResponse.json({ data: { redirectTo: "/dashboard" } }, { status: 201 });
  } catch (error) {
    if (error instanceof WorkspaceAlreadyExistsError) {
      return apiError("Your account already belongs to a wedding workspace.", 409);
    }
    return apiError("We could not create your workspace right now. Please try again.", 503);
  }
}
