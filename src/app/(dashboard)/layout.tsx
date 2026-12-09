import { Brand } from "@/components/shared/brand";
import { ButtonLink } from "@/components/ui/button";
import { dashboardNavigation } from "@/config/dashboard-navigation";
import Link from "next/link";

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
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
            <p className="eyebrow">Wedding workspace</p>
            <p className="dashboard-topbar-title">Plan with your people</p>
          </div>
          <ButtonLink href="/dashboard/members" variant="secondary">Invite family</ButtonLink>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
