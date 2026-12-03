"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Megaphone, ShieldCheck, FileSignature, Banknote,
  Flag, Activity, Target, FileText, Landmark, type LucideIcon,
} from "lucide-react";

interface Item { href: string; label: string; icon: LucideIcon }
const NAV: Item[] = [
  { href: "/fund", label: "Fund overview", icon: LayoutDashboard },
  { href: "/fund/calls", label: "Calls & applications", icon: Megaphone },
  { href: "/fund/diligence", label: "Due diligence & integrity", icon: ShieldCheck },
  { href: "/fund/grants", label: "Grants & contracts", icon: FileSignature },
  { href: "/fund/disbursement", label: "Disbursement & tranches", icon: Banknote },
  { href: "/fund/milestones", label: "Milestones & verification", icon: Flag },
  { href: "/fund/monitoring", label: "Portfolio & risk", icon: Activity },
  { href: "/fund/results", label: "Results & MEL", icon: Target },
  { href: "/fund/reports", label: "Reports & data", icon: FileText },
];

export function FundSidebar() {
  const pathname = usePathname();
  return (
    <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-navy/10 bg-navy-700 lg:flex">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold text-navy-900">
          <Landmark className="h-5 w-5" />
        </span>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">Fund Management</div>
          <div className="text-[11px] text-white/55">Portfolio &amp; Grants</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-6">
        {NAV.map((item) => {
          const active = pathname === item.href || (item.href !== "/fund" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}
              className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active ? "bg-white/10 font-medium text-white" : "text-white/70 hover:bg-white/5 hover:text-white")}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
