import { Brand } from "@/components/shared/brand";
import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { DashboardNav } from "@/features/dashboard/components/dashboard-nav";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");
  const weddingDateLabel = workspace.wedding.weddingDate
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(workspace.wedding.weddingDate)
    : null;

  return (
    <div className="dashboard-frame">
      <aside className="dashboard-sidebar">
        <div className="dashboard-sidebar-brand">
          <Brand />
          <p className="dashboard-wedding-name">{workspace.wedding.name}</p>
        </div>
        <div>
          <p className="dashboard-sidebar-label">Workspace</p>
          <DashboardNav />
        </div>
        <div className="dashboard-sidebar-footer">
          <p>{workspace.user.firstName}{workspace.user.lastName ? ` ${workspace.user.lastName}` : ""}</p>
          <LogoutButton />
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-context">
            <p className="dashboard-topbar-title">{workspace.wedding.name}{weddingDateLabel && ` · ${weddingDateLabel}`}</p>
          </div>
          <div className="dashboard-topbar-actions">
            <LogoutButton className="dashboard-mobile-logout" />
            <span aria-label={`Signed in as ${workspace.user.firstName}`} className="dashboard-user-avatar">{workspace.user.firstName.slice(0, 1).toUpperCase()}</span>
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
