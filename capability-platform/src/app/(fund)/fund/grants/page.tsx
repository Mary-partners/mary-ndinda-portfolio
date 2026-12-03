import { requireUser } from "@/lib/auth";
import { listGrants, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function GrantsPage() {
  const user = await requireUser();
  const grants = await listGrants(user.activeOrgId);
  const committed = grants.reduce((s, g) => s + g.amountEur, 0);
  const active = grants.filter((g) => g.status === "Active").length;
  const contracting = grants.filter((g) => g.status === "Contracting").length;

  return (
    <>
      <PageHeader
        title="Grants & Contracts"
        subtitle="Milestone-based catalytic grants and reimbursable grants. NDF is the sole contracting party; the fund team prepares and administers each agreement."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Grants under management" value={grants.length} tone="gold" />
        <StatCard label="Capital committed" value={eur(committed)} sub="€150k–€1m per grant" />
        <StatCard label="Active" value={active} tone="ok" />
        <StatCard label="In contracting" value={contracting} tone="navy" />
      </div>

      <Panel title="Grant register">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy/10">
                <th className="th">Grantee</th><th className="th">Reference</th><th className="th">Instrument</th>
                <th className="th">Amount</th><th className="th">Disbursed</th><th className="th">Tranches</th>
                <th className="th">Contracted</th><th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {grants.map((g) => {
                const disbursed = g.tranches.filter((t) => t.status === "Disbursed").reduce((s, t) => s + t.amountEur, 0);
                const done = g.tranches.filter((t) => t.status === "Disbursed").length;
                return (
                  <tr key={g.id} className="border-b border-navy/5 last:border-0">
                    <td className="td">
                      <div className="font-medium text-navy-700">{g.applicant.name}</div>
                      <div className="text-xs text-ink-muted">{g.applicant.sector} · {g.applicant.country}</div>
                    </td>
                    <td className="td font-mono text-xs">{g.reference}</td>
                    <td className="td">{g.type}</td>
                    <td className="td font-semibold text-navy-700">{eur(g.amountEur)}</td>
                    <td className="td">{eur(disbursed)}</td>
                    <td className="td">{done}/{g.tranches.length}</td>
                    <td className="td">{g.contractedAt ? fmtDate(g.contractedAt) : "—"}</td>
                    <td className="td"><Badge tone={g.status === "Active" ? "ok" : g.status === "Contracting" ? "info" : g.status === "Suspended" ? "bad" : "neutral"}>{g.status}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
