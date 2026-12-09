import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listInstitutions } from "@/lib/institutions";
import { setSubscriptionStatusAction, toggleModuleAction } from "@/app/actions/institutions";
import { viewAsAction } from "@/app/actions/admin-view";
import { MODULES } from "@/lib/tenancy/modules";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { CreateInstitutionForm } from "@/components/admin/CreateInstitutionForm";
import { fmtDate } from "@/lib/utils";
import { CheckCircle2, Users, Building2, Link2, Pause, Play, Archive, Eye } from "lucide-react";

export const dynamic = "force-dynamic";
const SITE = "https://www.managementcapitallab.com/platform";

export default async function InstitutionsPage({ searchParams }: { searchParams: Promise<{ created?: string; error?: string }> }) {
  const user = await requireUser();
  if (!user.isPlatformAdmin) redirect("/overview");
  const { created, error } = await searchParams;
  const orgs = await listInstitutions();

  const active = orgs.filter((o) => o.subscription?.status !== "archived");
  const live = orgs.filter((o) => o.subscription?.status === "active").length;

  return (
    <>
      <PageHeader title="Institutional customers" subtitle="Create and manage institutional workspaces. Each customer is an isolated tenant with its own programmes, portfolio and team." />

      {created && <div className="mb-4 flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/5 px-3 py-2.5 text-sm text-ok"><CheckCircle2 className="h-4 w-4" /> Institution created. Share the invitation link below with the administrator.</div>}
      {error && <div className="mb-4 rounded-xl border border-bad/20 bg-bad/5 px-3 py-2.5 text-sm text-bad">Please provide an organisation name, type and a valid administrator email.</div>}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Institutions" value={orgs.length} />
        <StatCard label="Active" value={live} tone="ok" />
        <StatCard label="Suspended / archived" value={orgs.length - live} />
      </div>

      <div className="mt-5"><CreateInstitutionForm /></div>

      <div className="mt-5 space-y-4">
        {active.length === 0 && <Panel title="No institutions yet"><p className="text-sm text-ink-muted">Create your first institutional customer above.</p></Panel>}
        {active.map((o) => {
          const enabled = new Set(o.entitlements.filter((e) => e.enabled).map((e) => e.module));
          const invite = o.invitations[0];
          const status = o.subscription?.status ?? "active";
          return (
            <div key={o.id} className="rounded-xl border border-navy/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-navy-700">{o.name}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${status === "active" ? "bg-ok/10 text-ok" : status === "suspended" ? "bg-warn/10 text-warn" : "bg-navy/10 text-ink-muted"}`}>{status}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-ink-muted">{o.type}{o.country ? ` · ${o.country}` : ""} · {o.subscription?.plan ?? "pilot"} plan · created {fmtDate(o.createdAt)}</div>
                </div>
                <div className="flex items-center gap-4 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {o._count.memberships} team</span>
                  <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {o._count.companies} enterprises</span>
                </div>
              </div>

              {/* module entitlements (click to toggle) */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {MODULES.map((m) => {
                  const on = enabled.has(m.key);
                  return (
                    <form key={m.key} action={toggleModuleAction}>
                      <input type="hidden" name="orgId" value={o.id} />
                      <input type="hidden" name="module" value={m.key} />
                      <input type="hidden" name="enabled" value={on ? "false" : "true"} />
                      <button className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${on ? "border-navy-700 bg-navy-700/5 text-navy-700" : "border-navy/15 text-ink-muted hover:bg-surface-muted"}`} title={on ? "Click to disable" : "Click to enable"}>
                        {on ? "● " : "○ "}{m.label}
                      </button>
                    </form>
                  );
                })}
              </div>

              {/* invitation + lifecycle */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-3">
                {invite ? (
                  <div className="min-w-0 text-xs">
                    <span className="inline-flex items-center gap-1 text-navy-700"><Link2 className="h-3.5 w-3.5" /> Pending invite for <span className="font-medium">{invite.email}</span></span>
                    <div className="mt-0.5 truncate text-ink-muted">{SITE}/invite/{invite.token}</div>
                  </div>
                ) : <span className="text-xs text-ink-muted">Administrator has accepted their invitation.</span>}
                <div className="flex items-center gap-2">
                  <form action={viewAsAction}><input type="hidden" name="orgId" value={o.id} /><button className="inline-flex items-center gap-1 rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1.5 text-xs font-medium text-gold-700 hover:bg-gold/20"><Eye className="h-3.5 w-3.5" /> View as</button></form>
                  {status !== "active" && (
                    <form action={setSubscriptionStatusAction}><input type="hidden" name="orgId" value={o.id} /><input type="hidden" name="status" value="active" /><button className="inline-flex items-center gap-1 rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs font-medium text-navy-700 hover:bg-surface-muted"><Play className="h-3.5 w-3.5" /> Activate</button></form>
                  )}
                  {status === "active" && (
                    <form action={setSubscriptionStatusAction}><input type="hidden" name="orgId" value={o.id} /><input type="hidden" name="status" value="suspended" /><button className="inline-flex items-center gap-1 rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs font-medium text-navy-700 hover:bg-surface-muted"><Pause className="h-3.5 w-3.5" /> Suspend</button></form>
                  )}
                  <form action={setSubscriptionStatusAction}><input type="hidden" name="orgId" value={o.id} /><input type="hidden" name="status" value="archived" /><button className="inline-flex items-center gap-1 rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted"><Archive className="h-3.5 w-3.5" /> Archive</button></form>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
