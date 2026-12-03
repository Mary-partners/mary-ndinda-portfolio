import { requireUser } from "@/lib/auth";
import { listApplications, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { ShieldCheck, Scale, FileSearch, Leaf } from "lucide-react";

export const dynamic = "force-dynamic";

const CHECKS = [
  { icon: FileSearch, title: "Counterparty screening", body: "Identity, registration and beneficial ownership verified before any recommendation to the Investment Committee." },
  { icon: Scale, title: "Sanctions controls", body: "Each counterparty screened against the sanctions lists named in NDF's Due Diligence Policy." },
  { icon: ShieldCheck, title: "Integrity due diligence", body: "Risk-based integrity DD and ongoing monitoring in line with NDF's Integrity Due Diligence Policy." },
  { icon: Leaf, title: "E&S and cross-cutting", body: "Environmental, social, gender and exclusion-list checks applied through a life-cycle approach." },
];

export default async function DiligencePage() {
  const user = await requireUser();
  const apps = await listApplications(user.activeOrgId);
  const inScope = apps.filter((a) => a.eligibility === "Eligible" && a.score != null);
  const cleared = inScope.filter((a) => a.ddStatus === "Cleared").length;
  const flags = inScope.filter((a) => a.ddStatus === "Flag raised").length;
  const inProgress = inScope.filter((a) => a.ddStatus === "In progress").length;

  return (
    <>
      <PageHeader
        title="Due Diligence & Integrity"
        subtitle="Risk-based counterparty screening, sanctions controls and integrity due diligence, applied before contracting and monitored through the hold."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Counterparties in DD" value={inScope.length} />
        <StatCard label="Cleared" value={cleared} tone="ok" />
        <StatCard label="In progress" value={inProgress} tone="warn" />
        <StatCard label="Flags raised" value={flags} sub="award held pending resolution" tone={flags ? "bad" : "ok"} />
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CHECKS.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className="card p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-700 text-gold"><Icon className="h-5 w-5" /></span>
              <div className="mt-3 text-sm font-semibold text-navy-700">{c.title}</div>
              <p className="mt-1 text-xs text-ink-muted">{c.body}</p>
            </div>
          );
        })}
      </div>

      <Panel title="Counterparty screening register">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy/10">
                <th className="th">Counterparty</th><th className="th">Country</th><th className="th">Counterparty screening</th>
                <th className="th">Sanctions</th><th className="th">Integrity DD</th><th className="th">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {inScope.map((a) => {
                const flagged = a.ddStatus === "Flag raised";
                const screening = flagged ? "Discrepancy" : a.ddStatus === "In progress" ? "Under way" : "Verified";
                return (
                  <tr key={a.id} className="border-b border-navy/5 last:border-0">
                    <td className="td font-medium text-navy-700">{a.applicant.name}</td>
                    <td className="td">{a.applicant.country}</td>
                    <td className="td"><Badge tone={flagged ? "bad" : a.ddStatus === "In progress" ? "info" : "ok"}>{screening}</Badge></td>
                    <td className="td"><Badge tone={a.sanctionsStatus === "Clear" ? "ok" : a.sanctionsStatus === "Hit" ? "bad" : "neutral"}>{a.sanctionsStatus}</Badge></td>
                    <td className="td"><Badge tone={a.ddStatus === "Cleared" ? "ok" : flagged ? "bad" : a.ddStatus === "In progress" ? "info" : "neutral"}>{a.ddStatus}</Badge></td>
                    <td className="td text-ink-muted">{a.recommendation ?? (a.ddStatus === "Cleared" ? "Cleared to proceed" : "Pending")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-muted">Initial screening or shortlisting does not constitute final integrity clearance; NDF retains final clearance and veto rights.</p>
      </Panel>
    </>
  );
}
