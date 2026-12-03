import { requireUser } from "@/lib/auth";
import { listIndicators, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

const fmtVal = (n: number | null, unit: string) => (unit === "€" ? eur(n ?? 0) : (n ?? 0).toLocaleString());

export default async function ResultsPage() {
  const user = await requireUser();
  const indicators = await listIndicators(user.activeOrgId);
  const sdgs = Array.from(new Set(indicators.map((i) => i.sdg).filter(Boolean))) as string[];
  const ghg = indicators.find((i) => i.name.includes("GHG"));
  const people = indicators.find((i) => i.name.includes("resilience"));
  const capital = indicators.find((i) => i.name.includes("capital"));

  return (
    <>
      <PageHeader
        title="Results & MEL"
        subtitle="Monitoring, evaluation and learning against the Fund's results framework, with cross-cutting gender, youth and SDG tracking underpinned by portfolio data."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="GHG emissions avoided" value={`${((ghg?.actual ?? 0) / 1000).toFixed(0)}k`} sub={`tCO₂e/yr · target ${((ghg?.target ?? 0) / 1000).toFixed(0)}k`} tone="ok" />
        <StatCard label="People more resilient" value={`${((people?.actual ?? 0) / 1000).toFixed(0)}k`} sub="52% women · 44% youth" tone="gold" />
        <StatCard label="Private capital mobilised" value={eur(capital?.actual ?? 0)} sub={`target ${eur(capital?.target ?? 0)}`} />
        <StatCard label="SDGs contributed to" value={sdgs.length} sub={sdgs.join(" · ")} />
      </div>

      <Panel title="Results framework">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy/10">
                <th className="th">Indicator</th><th className="th">Level</th><th className="th">SDG</th>
                <th className="th">Progress</th><th className="th">Actual / target</th><th className="th">Disaggregation</th>
              </tr>
            </thead>
            <tbody>
              {indicators.map((i) => {
                const pct = i.target ? Math.min(100, Math.round(((i.actual ?? 0) / i.target) * 100)) : 0;
                return (
                  <tr key={i.id} className="border-b border-navy/5 last:border-0">
                    <td className="td font-medium text-navy-700">{i.name}</td>
                    <td className="td">{i.level}</td>
                    <td className="td"><Badge tone="info">{i.sdg}</Badge></td>
                    <td className="td" style={{ minWidth: 160 }}>
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-28 rounded-full bg-navy/10"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${pct}%` }} /></div>
                        <span className="text-xs text-ink-muted">{pct}%</span>
                      </div>
                    </td>
                    <td className="td">{fmtVal(i.actual, i.unit)} / {fmtVal(i.target, i.unit)}{i.unit !== "€" ? ` ${i.unit}` : ""}</td>
                    <td className="td text-ink-muted">{i.disaggregation ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-muted">Gender mainstreaming, environmental sustainability, biodiversity, anti-corruption and poverty reduction are tracked through the project cycle and reported to NDF and donors.</p>
      </Panel>
    </>
  );
}
