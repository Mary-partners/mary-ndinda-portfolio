import { requireUser } from "@/lib/auth";
import { listRisks, listGrants, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function MonitoringPage() {
  const user = await requireUser();
  const [risks, grants] = await Promise.all([listRisks(user.activeOrgId), listGrants(user.activeOrgId)]);
  const high = risks.filter((r) => r.severity === "High" && r.status !== "Closed").length;
  const open = risks.filter((r) => r.status !== "Closed").length;

  return (
    <>
      <PageHeader
        title="Portfolio Monitoring & Risk"
        subtitle="Project progress and a live risk register across financial, delivery, integrity and E&S risks, escalated to Fund level for reporting and audit."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Grants monitored" value={grants.length} />
        <StatCard label="Open risks" value={open} tone={open ? "warn" : "ok"} />
        <StatCard label="High severity" value={high} tone={high ? "bad" : "ok"} />
        <StatCard label="On-track grantees" value={`${grants.filter((g) => g.status === "Active").length}/${grants.length}`} tone="ok" />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel title="Risk register" className="lg:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy/10">
                  <th className="th">Risk</th><th className="th">Type</th><th className="th">Severity</th><th className="th">Status</th><th className="th">Owner</th>
                </tr>
              </thead>
              <tbody>
                {risks.map((r) => (
                  <tr key={r.id} className="border-b border-navy/5 last:border-0">
                    <td className="td">
                      <div className="font-medium text-navy-700">{r.title}</div>
                      {r.note && <div className="text-xs text-ink-muted">{r.note}</div>}
                    </td>
                    <td className="td">{r.category}</td>
                    <td className="td"><Badge tone={r.severity === "High" ? "bad" : r.severity === "Medium" ? "warn" : "neutral"}>{r.severity}</Badge></td>
                    <td className="td"><Badge tone={r.status === "Closed" ? "ok" : r.status === "Mitigating" ? "info" : "neutral"}>{r.status}</Badge></td>
                    <td className="td text-ink-muted">{r.owner ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Grantee delivery status" className="lg:col-span-2">
          <ul className="space-y-3">
            {grants.map((g) => {
              const done = g.tranches.filter((t) => t.status === "Disbursed").length;
              const pct = Math.round((done / Math.max(1, g.tranches.length)) * 100);
              return (
                <li key={g.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-navy-700">{g.applicant.name}</span>
                    <span className="text-ink-muted">{done}/{g.tranches.length} milestones</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-navy/10"><div className="h-2 rounded-full bg-gold" style={{ width: `${pct}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
