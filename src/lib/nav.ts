import {
  LayoutDashboard,
  Users,
  UserCog,
  Settings,
  Building2,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** exact match only (don't highlight on nested routes) */
  exact?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, exact: true },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Agents", href: "/agents", icon: UserCog },
  { label: "Projects", href: "/settings/projects", icon: Building2 },
  { label: "Settings", href: "/settings", icon: Settings, exact: true },
];

/** bottom nav on mobile — a focused subset */
export const MOBILE_NAV: NavItem[] = [
  { label: "Home", href: "/", icon: LayoutDashboard, exact: true },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "Agents", href: "/agents", icon: UserCog },
  { label: "Settings", href: "/settings", icon: Settings, exact: true },
];
