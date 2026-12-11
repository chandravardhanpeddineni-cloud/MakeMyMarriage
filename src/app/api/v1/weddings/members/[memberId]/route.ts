import { NextResponse } from "next/server";
import { getSessionUserId } from "@/features/auth/session";
import {
  InvitationPermissionError,
  SelfRemovalError,
  SelfRoleChangeError,
  WorkspaceMemberNotFoundError,
  WorkspaceOwnerRemovalError,
  WorkspaceOwnerRoleChangeError,
  changeWorkspaceMemberRole,
  removeWorkspaceMember,
} from "@/features/weddings/services/invitation-service";
import { weddingMemberRoleSchema } from "@/features/weddings/schemas";
import { apiError, isSameOriginRequest, validationError } from "@/lib/http";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: RouteContext<"/api/v1/weddings/members/[memberId]">) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to change a member role.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Request body must be valid JSON.", 400);
  }
  const parsed = weddingMemberRoleSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const { memberId } = await context.params;
  try {
    await changeWorkspaceMemberRole(userId, memberId, parsed.data.role);
    return NextResponse.json({ data: { updated: true } });
  } catch (error) {
    if (error instanceof InvitationPermissionError) return apiError("Only workspace admins can change member roles.", 403);
    if (error instanceof WorkspaceOwnerRoleChangeError) return apiError("The workspace owner’s role cannot be changed.", 409);
    if (error instanceof SelfRoleChangeError) return apiError("You cannot change your own workspace role.", 409);
    if (error instanceof WorkspaceMemberNotFoundError) return apiError("The workspace member could not be found.", 404);
    return apiError("We could not update this member’s role right now.", 503);
  }
}

export async function DELETE(request: Request, context: RouteContext<"/api/v1/weddings/members/[memberId]">) {
  if (!isSameOriginRequest(request)) return apiError("Request could not be verified.", 403);
  const userId = await getSessionUserId();
  if (!userId) return apiError("Sign in to remove a workspace member.", 401);

  const { memberId } = await context.params;
  try {
    await removeWorkspaceMember(userId, memberId);
    return NextResponse.json({ data: { removed: true } });
  } catch (error) {
    if (error instanceof InvitationPermissionError) return apiError("Only workspace admins can remove members.", 403);
    if (error instanceof WorkspaceOwnerRemovalError) return apiError("The workspace owner cannot be removed.", 409);
    if (error instanceof SelfRemovalError) return apiError("You cannot remove your own workspace access.", 409);
    if (error instanceof WorkspaceMemberNotFoundError) return apiError("The workspace member could not be found.", 404);
    return apiError("We could not remove this workspace member right now.", 503);
  }
}
