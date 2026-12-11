import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import {
  AccountAlreadyHasWorkspaceError,
  InvitationAlreadyAcceptedError,
  InvitationEmailMismatchError,
  InvitationExpiredError,
  InvitationNotFoundError,
  InvitationRevokedError,
  acceptWorkspaceInvitation,
} from "@/features/weddings/services/invitation-service";
import { apiError, isSameOriginRequest } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request, context: RouteContext<"/api/v1/invites/[token]/accept">) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in with the invited email to accept this invitation.", 401);
  const { token } = await context.params;
  try {
    await acceptWorkspaceInvitation(userId, token);
    return NextResponse.json({ data: { redirectTo: "/dashboard" } });
  } catch (error) {
    if (error instanceof InvitationEmailMismatchError) return apiError("This invitation was sent to a different email address. Sign in with the invited email to join.", 403);
    if (error instanceof InvitationExpiredError) return apiError("This invitation has expired. Ask the inviter to send a new invitation.", 410);
    if (error instanceof InvitationRevokedError) return apiError("This invitation has been revoked. Ask the inviter to send a new one.", 410);
    if (error instanceof InvitationAlreadyAcceptedError) return apiError("This invitation has already been accepted.", 409);
    if (error instanceof AccountAlreadyHasWorkspaceError) return apiError("Your account already belongs to a wedding workspace.", 409);
    if (error instanceof InvitationNotFoundError) return apiError("This invitation could not be found.", 404);
    return apiError("We could not accept this invitation right now.", 503);
  }
}
