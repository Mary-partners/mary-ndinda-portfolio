import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canInOrg } from "@/lib/tenancy/access";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Founders get their own simple dashboard, not the institutional app.
  if (user.role === "FOUNDER" && !user.isPlatformAdmin) redirect("/me");

  const canReadTeam = user.activeOrgId ? canInOrg(user, user.activeOrgId, "team", "read") : false;

  return (
    <div className="flex min-h-screen">
      <Sidebar isPlatformAdmin={user.isPlatformAdmin} canReadTeam={canReadTeam} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} />
        <main className="flex-1 px-5 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
