import { NextResponse } from "next/server";
import { signupSchema } from "@/features/auth/schemas";
import { AccountAlreadyExistsError, registerAccount } from "@/features/auth/services/auth-service";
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

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    validateSessionConfiguration();
  } catch {
    return apiError("Authentication is not configured. Set JWT_SECRET to a random value of at least 32 bytes.", 503);
  }

  try {
    const userId = await registerAccount(parsed.data);
    await setSessionCookie(userId);
    return NextResponse.json({ data: { redirectTo: "/wedding/new" } }, { status: 201 });
  } catch (error) {
    if (error instanceof AccountAlreadyExistsError) {
      return apiError("An account with this email already exists.", 409);
    }
    return apiError("We could not create your account right now. Please try again.", 503);
  }
}
