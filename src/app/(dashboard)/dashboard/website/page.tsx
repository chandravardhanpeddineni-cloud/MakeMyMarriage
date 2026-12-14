import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { WebsiteEditor } from "@/features/website/components/website-editor";
import { getWorkspaceWebsite } from "@/features/website/services/website-service";

export const runtime = "nodejs";

export default async function WebsitePage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding || !workspace.membership) redirect("/wedding/new");
  const data = await getWorkspaceWebsite(String(workspace.user._id));
  return <WebsiteEditor initialData={data} />;
}
