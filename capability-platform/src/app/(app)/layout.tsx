import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canInOrg } from "@/lib/tenancy/access";
import { isOnboardingDone } from "@/lib/onboarding";
import { getEnabledModules } from "@/lib/institutions";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { exitViewAsAction } from "@/app/actions/admin-view";
import { Eye } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Founders get their own simple dashboard, not the institutional app
  // (but a platform admin viewing a workspace read-only stays here).
  if (user.role === "FOUNDER" && !user.isPlatformAdmin && !user.viewingAs) redirect("/me");

  const canReadTeam = user.activeOrgId ? canInOrg(user, user.activeOrgId, "team", "read") : false;
  let needsOnboarding = false;
  // null = no module gating (platform admins only). A non-admin without an active
  // org gets an empty set, so module-gated items are hidden rather than shown.
  let enabledModules: string[] | null = null;
  if (!user.isPlatformAdmin) {
    enabledModules = user.activeOrgId ? await getEnabledModules(user.activeOrgId) : [];
  }
  if (user.activeOrgId && canInOrg(user, user.activeOrgId, "org_settings", "update")) {
    const org = await prisma.organisation.findUnique({ where: { id: user.activeOrgId }, select: { onboardingStep: true } });
    needsOnboarding = Boolean(org) && !isOnboardingDone(org!.onboardingStep);
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar isPlatformAdmin={user.isPlatformAdmin} canReadTeam={canReadTeam} needsOnboarding={needsOnboarding} enabledModules={enabledModules} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} />
        {user.viewingAs && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-gold/40 bg-gold/15 px-5 py-2 text-sm text-navy-700 lg:px-8">
            <span className="flex items-center gap-2"><Eye className="h-4 w-4 text-gold-700" /> Viewing <b className="font-semibold">{user.viewingAs.orgName}</b> as read-only. You can review everything but cannot make changes.</span>
            <form action={exitViewAsAction}><button className="btn-outline px-3 py-1 text-xs">Exit view</button></form>
          </div>
        )}
        <main className="flex-1 px-5 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
