import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import { InvitationAlreadyAcceptedError, InvitationExpiredError, InvitationNotFoundError, InvitationPermissionError, revokeWorkspaceInvitation } from "@/features/weddings/services/invitation-service";
import { apiError, isSameOriginRequest } from "@/lib/http";

export const runtime = "nodejs";

export async function DELETE(request: Request, context: RouteContext<"/api/v1/weddings/invitations/[invitationId]">) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to revoke an invitation.", 401);
  const { invitationId } = await context.params;
  try {
    await revokeWorkspaceInvitation(userId, invitationId);
    return NextResponse.json({ data: { revoked: true } });
  } catch (error) {
    if (error instanceof InvitationPermissionError) return apiError("Only workspace admins can revoke invitations.", 403);
    if (error instanceof InvitationExpiredError) return apiError("This invitation has already expired.", 409);
    if (error instanceof InvitationAlreadyAcceptedError) return apiError("This invitation has already been accepted.", 409);
    if (error instanceof InvitationNotFoundError) return apiError("The invitation could not be found.", 404);
    return apiError("We could not revoke this invitation right now.", 503);
  }
}
