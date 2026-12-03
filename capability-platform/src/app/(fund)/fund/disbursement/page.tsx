import { requireUser } from "@/lib/auth";
import { listTranches, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TRANCHE_TONE: Record<string, "neutral" | "ok" | "warn" | "info" | "gold"> = {
  Pending: "neutral", "Milestone met": "info", Requested: "warn", Approved: "gold", Disbursed: "ok",
};

export default async function DisbursementPage() {
  const user = await requireUser();
  const tranches = await listTranches(user.activeOrgId);
  const committed = tranches.reduce((s, t) => s + t.amountEur, 0);
  const disbursed = tranches.filter((t) => t.status === "Disbursed").reduce((s, t) => s + t.amountEur, 0);
  const requested = tranches.filter((t) => t.status === "Requested").reduce((s, t) => s + t.amountEur, 0);
  const approved = tranches.filter((t) => t.status === "Approved").reduce((s, t) => s + t.amountEur, 0);
  const sorted = [...tranches].sort((a, b) => {
    const order = { Requested: 0, Approved: 1, "Milestone met": 2, Disbursed: 3, Pending: 4 } as Record<string, number>;
    return (order[a.status] ?? 9) - (order[b.status] ?? 9);
  });

  return (
    <>
      <PageHeader
        title="Disbursement & Tranches"
        subtitle="Milestone-linked tranches released only on verified achievement and the Fund Manager's approval, with full segregation of funds and reconciliation."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Committed (scheduled)" value={eur(committed)} />
        <StatCard label="Disbursed" value={eur(disbursed)} sub="reconciled against grant ledgers" tone="ok" />
        <StatCard label="Approved, not yet paid" value={eur(approved)} tone="gold" />
        <StatCard label="Requested — awaiting NDF" value={eur(requested)} sub="Fund-Manager approval gate" tone="warn" />
      </div>

      <Panel title="Disbursement workflow" className="mb-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {["Milestone met", "Evidence verified", "Disbursement requested", "Fund Manager approves", "Funds released & reconciled"].map((step, i, arr) => (
            <span key={step} className="flex items-center gap-2">
              <span className="rounded-full bg-navy/5 px-3 py-1.5 text-navy-700">{i + 1}. {step}</span>
              {i < arr.length - 1 && <span className="text-ink-muted">→</span>}
            </span>
          ))}
        </div>
      </Panel>

      <Panel title="Tranche schedule">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy/10">
                <th className="th">Grantee</th><th className="th">#</th><th className="th">Milestone</th>
                <th className="th">Amount</th><th className="th">Target</th><th className="th">Verified</th><th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((t) => (
                <tr key={t.id} className="border-b border-navy/5 last:border-0">
                  <td className="td font-medium text-navy-700">{t.applicant.name}</td>
                  <td className="td">{t.number}</td>
                  <td className="td">{t.milestone}</td>
                  <td className="td font-semibold text-navy-700">{eur(t.amountEur)}</td>
                  <td className="td text-ink-muted">{t.targetDate ? fmtDate(t.targetDate) : "—"}</td>
                  <td className="td text-ink-muted">{t.verifiedAt ? fmtDate(t.verifiedAt) : "—"}</td>
                  <td className="td"><Badge tone={TRANCHE_TONE[t.status] ?? "neutral"}>{t.status === "Requested" ? "Requested · awaiting NDF" : t.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-muted">Fund resources are held in segregation; every tranche is reconciled and recorded for complete audit and reporting in line with NDF requirements.</p>
      </Panel>
    </>
  );
}
