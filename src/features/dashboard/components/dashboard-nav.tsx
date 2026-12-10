"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dashboardNavigation } from "@/config/dashboard-navigation";

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="dashboard-nav">
      {dashboardNavigation.map(({ label, href, icon: Icon }) => (
        <Link aria-current={pathname === href ? "page" : undefined} href={href} key={href}>
          <Icon aria-hidden="true" size={18} strokeWidth={1.7} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
