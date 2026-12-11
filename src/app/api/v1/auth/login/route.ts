import { NextResponse } from "next/server";
import { loginSchema } from "@/features/auth/schemas";
import { authenticateAccount } from "@/features/auth/services/auth-service";
import { setSessionCookie, validateSessionConfiguration } from "@/features/auth/session";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Request body must be valid JSON.", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    validateSessionConfiguration();
  } catch {
    return apiError("Authentication is not configured. Set JWT_SECRET to a random value of at least 32 bytes.", 503);
  }

  let failureStage = "account authentication";
  try {
    const account = await authenticateAccount(parsed.data);
    if (!account) {
      return apiError("Email or password is incorrect.", 401);
    }
    failureStage = "session creation";
    await setSessionCookie(account.userId, { rememberMe: parsed.data.rememberMe });
    return NextResponse.json({ data: { redirectTo: account.hasWorkspace ? "/dashboard" : "/wedding/new" } });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "UnknownError";
    const errorCode = typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
    console.error("[auth.login] Request failed", { stage: failureStage, errorName, errorCode });
    return apiError("We could not sign you in right now. Please try again.", 503);
  }
}
