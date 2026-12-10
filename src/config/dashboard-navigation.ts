import {
  CalendarDays,
  CheckSquare,
  CircleDollarSign,
  Globe2,
  Images,
  LayoutDashboard,
  Mail,
  Radio,
  Store,
  UserRoundCog,
  UsersRound,
} from "lucide-react";

export const dashboardNavigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Events", href: "/dashboard/events", icon: CalendarDays },
  { label: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
  { label: "Guests", href: "/dashboard/guests", icon: UsersRound },
  { label: "Invitations", href: "/dashboard/invitations", icon: Mail },
  { label: "Members", href: "/dashboard/members", icon: UserRoundCog },
  { label: "Vendors", href: "/dashboard/vendors", icon: Store },
  { label: "Expenses", href: "/dashboard/expenses", icon: CircleDollarSign },
  { label: "Wedding Website", href: "/dashboard/website", icon: Globe2 },
  { label: "Gallery", href: "/dashboard/gallery", icon: Images },
  { label: "Livestream", href: "/dashboard/livestream", icon: Radio },
] as const;
