import {
  LayoutDashboard, Building2, Briefcase, ClipboardCheck, Gauge, ListChecks,
  KanbanSquare, CalendarClock, ShieldCheck, LineChart, PieChart, FileText,
  BookOpen, Settings, Compass, Landmark, Users, Rocket, type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; platformAdminOnly?: boolean; teamOnly?: boolean; onboardingOnly?: boolean }

export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/institutions", label: "Institutions", icon: Landmark, platformAdminOnly: true },
  { href: "/onboarding", label: "Finish setup", icon: Rocket, onboardingOnly: true },
  { href: "/how-it-works", label: "How it works", icon: Compass },
  { href: "/organisations", label: "Organisations & Programmes", icon: Building2 },
  { href: "/portfolio", label: "Enterprise Portfolio", icon: Briefcase },
  { href: "/diagnostics", label: "Management Diagnostics", icon: ClipboardCheck },
  { href: "/scores", label: "Capability Scores", icon: Gauge },
  { href: "/plans", label: "Improvement Plans", icon: ListChecks },
  { href: "/implementation", label: "Implementation Tracker", icon: KanbanSquare },
  { href: "/sessions", label: "Advisory Sessions", icon: CalendarClock },
  { href: "/evidence", label: "Evidence & Verification", icon: ShieldCheck },
  { href: "/performance", label: "Business Performance", icon: LineChart },
  { href: "/intelligence", label: "Portfolio Intelligence", icon: PieChart },
  { href: "/reports", label: "Reports & Exports", icon: FileText },
  { href: "/research", label: "Research & Methodology", icon: BookOpen },
  { href: "/team", label: "Team", icon: Users, teamOnly: true },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;
