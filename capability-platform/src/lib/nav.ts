import {
  LayoutDashboard, Building2, Briefcase, ClipboardCheck, Gauge, ListChecks,
  KanbanSquare, CalendarClock, ShieldCheck, LineChart, PieChart, FileText,
  BookOpen, Settings, Compass, Landmark, Users, Rocket, LifeBuoy, type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon; platformAdminOnly?: boolean; teamOnly?: boolean; onboardingOnly?: boolean; module?: string }

// `module` gates the item behind an organisation's module entitlements (brief §29).
// Items with no `module` always show (subject to the role/onboarding gates).
// Platform admins bypass module gating entirely.
export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/institutions", label: "Organisations", icon: Landmark, platformAdminOnly: true },
  { href: "/onboarding", label: "Finish setup", icon: Rocket, onboardingOnly: true },
  { href: "/how-it-works", label: "How it works", icon: Compass },
  { href: "/organisations", label: "Organisations & Programmes", icon: Building2, module: "programmes" },
  { href: "/portfolio", label: "Company Portfolio", icon: Briefcase, module: "portfolio" },
  { href: "/diagnostics", label: "Management Diagnostics", icon: ClipboardCheck },
  { href: "/scores", label: "Capability Scores", icon: Gauge },
  { href: "/plans", label: "Improvement Plans", icon: ListChecks, module: "valuecreation" },
  { href: "/implementation", label: "Implementation Tracker", icon: KanbanSquare, module: "valuecreation" },
  { href: "/sessions", label: "Advisory Sessions", icon: CalendarClock, module: "valuecreation" },
  { href: "/evidence", label: "Evidence & Verification", icon: ShieldCheck, module: "valuecreation" },
  { href: "/performance", label: "Business Performance", icon: LineChart, module: "financial" },
  { href: "/intelligence", label: "Portfolio Intelligence", icon: PieChart, module: "reports" },
  { href: "/reports", label: "Reports & Exports", icon: FileText, module: "reports" },
  { href: "/research", label: "Research & Methodology", icon: BookOpen, platformAdminOnly: true },
  { href: "/team", label: "Team", icon: Users, teamOnly: true },
  { href: "/support", label: "Help & support", icon: LifeBuoy },
  { href: "/settings", label: "Settings", icon: Settings },
];
