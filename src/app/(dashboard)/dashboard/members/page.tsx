import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { MembersWorkspace } from "@/features/weddings/components/members-workspace";
import { listWorkspaceInvitations, listWorkspaceMembers } from "@/features/weddings/services/invitation-service";

export const metadata: Metadata = { title: "Workspace members" };

export default async function MembersPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding || !workspace.membership) redirect("/wedding/new");

  const [members, invitations] = await Promise.all([
    listWorkspaceMembers(String(workspace.user._id)),
    listWorkspaceInvitations(String(workspace.user._id)),
  ]);

  return (
    <MembersWorkspace
      canManage={workspace.membership.role === "OWNER" || workspace.membership.role === "ADMIN"}
      invitations={invitations}
      members={members}
      weddingName={workspace.wedding.name}
    />
  );
}
