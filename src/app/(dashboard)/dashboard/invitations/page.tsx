import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { getWeddingGuestWorkspace } from "@/features/guests/services/guest-service";
import { InvitationsWorkspace } from "@/features/guests/components/invitations-workspace";

export default async function InvitationsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");

  const data = await getWeddingGuestWorkspace(String(workspace.user._id));
  return <InvitationsWorkspace {...data} />;
}
