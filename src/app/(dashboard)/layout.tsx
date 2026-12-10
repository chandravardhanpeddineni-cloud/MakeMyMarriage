import { Brand } from "@/components/shared/brand";
import { dashboardNavigation } from "@/config/dashboard-navigation";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentWorkspace } from "@/features/auth/session";
import { LogoutButton } from "@/features/auth/components/logout-button";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/wedding/new");

  return (
    <div className="dashboard-frame">
      <aside className="dashboard-sidebar">
        <Brand />
        <div>
          <p className="mb-2 px-3 text-[0.68rem] tracking-[0.18em] text-[var(--color-muted)] uppercase">Workspace</p>
          <nav aria-label="Dashboard" className="dashboard-nav">
            {dashboardNavigation.map(({ label, href }) => (
              <Link href={href} key={href}>{label}</Link>
            ))}
          </nav>
        </div>
        <p className="mt-auto px-3 text-xs leading-5 text-[var(--color-muted)]">Planning together, one detail at a time.</p>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-context">
            <p className="eyebrow">{workspace.wedding.name}</p>
            <p className="dashboard-topbar-title">Planning with {workspace.user.firstName}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link className="button button-secondary" href="/dashboard/members">Invite family</Link>
            <LogoutButton />
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
