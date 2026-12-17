import { NextResponse } from "next/server";
import { EmailDeliveryError, EmailNotConfiguredError } from "@/features/email/services/email-service";
import {
  AccountAlreadyHasWorkspaceError,
  InvitationPermissionError,
  InviteeAlreadyMemberError,
  PendingInvitationExistsError,
  createWorkspaceInvitation,
} from "@/features/weddings/services/invitation-service";
import { weddingInviteSchema } from "@/features/weddings/schemas";
import { getSessionUserId } from "@/features/auth/session";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";
import { readServerEnv } from "@/lib/env/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to invite a workspace member.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Request body must be valid JSON.", 400);
  }
  const parsed = weddingInviteSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const configuredAppUrl = readServerEnv().NEXT_PUBLIC_APP_URL;
  if (process.env.NODE_ENV === "production" && !configuredAppUrl) {
    return apiError("Invitation links are not configured for this deployment. Set NEXT_PUBLIC_APP_URL.", 503);
  }

  try {
    const origin = configuredAppUrl ? new URL(configuredAppUrl).origin : new URL(request.url).origin;
    const invitation = await createWorkspaceInvitation(userId, { ...parsed.data, origin });
    return NextResponse.json({ data: { invitation } }, { status: 201 });
  } catch (error) {
    if (error instanceof InvitationPermissionError) return apiError("Only workspace admins can send invitations.", 403);
    if (error instanceof InviteeAlreadyMemberError) return apiError("This person is already a member of the workspace.", 409);
    if (error instanceof AccountAlreadyHasWorkspaceError) return apiError("This account already belongs to another wedding workspace.", 409);
    if (error instanceof PendingInvitationExistsError) return apiError("A pending invitation already exists for this email.", 409);
    if (error instanceof EmailNotConfiguredError) return apiError("Email delivery is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.", 503);
    if (error instanceof EmailDeliveryError) return apiError("We could not send this invitation right now. Please try again.", 502);
    return apiError("We could not create this invitation right now. Please try again.", 503);
  }
}
