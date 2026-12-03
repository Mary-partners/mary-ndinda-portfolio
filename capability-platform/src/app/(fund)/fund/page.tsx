import { requireUser } from "@/lib/auth";
import { fundOverview, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

const SECTOR_COLORS: Record<string, string> = {
  "Sustainable agriculture": "#2e7d5b",
  "Circular economy": "#c2a24b",
  "Water management": "#1b6ca8",
  "Blue economy": "#126e82",
  "Biodiversity conservation": "#6b8f2e",
};

export default async function FundOverviewPage() {
  const user = await requireUser();
  const o = await fundOverview(user.activeOrgId);
  const f = o.funnel;
  const funnel = [
    { k: "Applications received", v: f.received },
    { k: "Eligible", v: f.eligible },
    { k: "Assessed & scored", v: f.assessed },
    { k: "Shortlisted / in DD", v: f.shortlisted },
    { k: "Awarded", v: f.awarded },
  ];
  const sectorRows = Object.entries(o.bySector).sort((a, b) => b[1] - a[1]);
  const maxSector = Math.max(1, ...sectorRows.map(([, v]) => v));
  const disbursePct = o.committed ? Math.round((o.disbursed / o.committed) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Fund Portfolio Overview"
        subtitle={o.call ? `${o.call.name} · ${o.call.code} · ${o.call.geography ?? ""}` : "Portfolio overview"}
        actions={<Badge tone="gold">{o.call?.status ?? "—"}</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Capital committed" value={eur(o.committed)} sub={`${o.awardedCount} grantees under contract`} tone="gold" />
        <StatCard label="Disbursed to date" value={eur(o.disbursed)} sub={`${disbursePct}% of committed, milestone-linked`} tone="ok" />
        <StatCard label="Pipeline under review" value={eur(o.pipelineValue)} sub={`${f.received} applications this round`} />
        <StatCard label="Awaiting Fund-Manager approval" value={o.awaitingApproval.length} sub="disbursement requests in queue" tone={o.awaitingApproval.length ? "warn" : "ok"} />
        <StatCard label="Countries reached" value={o.countries} sub="across Sub-Saharan Africa" />
        <StatCard label="Women-led grantees" value={`${o.womanLed} of ${o.awardedCount}`} sub="gender mainstreaming" />
        <StatCard label="Youth-led grantees" value={`${o.youthLed} of ${o.awardedCount}`} sub="youth inclusion" />
        <StatCard label="Open risks" value={o.openRisks} sub={`${o.highRisks} high · ${o.integrityFlags} integrity flag`} tone={o.highRisks ? "bad" : "navy"} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Pipeline funnel (this call)">
          <div className="space-y-3">
            {funnel.map((row) => (
              <div key={row.k} className="flex items-center gap-3">
                <div className="w-48 shrink-0 text-sm text-navy-700">{row.k}</div>
                <div className="h-2.5 flex-1 rounded-full bg-navy/10">
                  <div className="h-2.5 rounded-full bg-gold" style={{ width: `${(row.v / Math.max(1, f.received)) * 100}%` }} />
                </div>
                <div className="w-8 text-right text-sm font-semibold text-navy-700">{row.v}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-ink-muted">Decisions rest with NDF and the Investment Committee; the fund team screens, assesses and prepares recommendations.</p>
        </Panel>

        <Panel title="Committed capital by priority sector">
          <div className="space-y-3">
            {sectorRows.map(([sector, val]) => (
              <div key={sector} className="flex items-center gap-3">
                <div className="w-48 shrink-0 text-sm text-navy-700">{sector}</div>
                <div className="h-2.5 flex-1 rounded-full bg-navy/10">
                  <div className="h-2.5 rounded-full" style={{ width: `${(val / maxSector) * 100}%`, background: SECTOR_COLORS[sector] ?? "#c2a24b" }} />
                </div>
                <div className="w-14 text-right text-sm font-semibold text-navy-700">{eur(val)}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Panel title="Disbursement requests awaiting approval" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy/10">
                  <th className="th">Grantee</th><th className="th">Milestone</th><th className="th">Tranche</th><th className="th">Status</th>
                </tr>
              </thead>
              <tbody>
                {o.awaitingApproval.length === 0 && <tr><td className="td text-ink-muted" colSpan={4}>No requests in the queue.</td></tr>}
                {o.awaitingApproval.map((t) => (
                  <tr key={t.id} className="border-b border-navy/5 last:border-0">
                    <td className="td font-medium text-navy-700">{t.applicantName}</td>
                    <td className="td">{t.milestone}</td>
                    <td className="td">{eur(t.amountEur)}</td>
                    <td className="td"><Badge tone="warn">Requested · awaiting NDF</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Results so far (MEL)">
          <ul className="space-y-3">
            {o.indicators.slice(0, 5).map((i) => {
              const pct = i.target ? Math.min(100, Math.round(((i.actual ?? 0) / i.target) * 100)) : 0;
              const fmt = (n: number | null) => i.unit === "€" ? eur(n ?? 0) : `${(n ?? 0).toLocaleString()}`;
              return (
                <li key={i.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-navy-700">{i.name}</span>
                    <span className="text-ink-muted">{fmt(i.actual)} / {fmt(i.target)}{i.unit !== "€" ? ` ${i.unit}` : ""}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-navy/10"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${pct}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
