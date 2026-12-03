import { requireUser } from "@/lib/auth";
import { listTranches, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MilestonesPage() {
  const user = await requireUser();
  const tranches = await listTranches(user.activeOrgId);
  const verified = tranches.filter((t) => t.verifiedAt).length;
  const awaiting = tranches.filter((t) => !t.verifiedAt && t.status !== "Pending").length;
  const upcoming = tranches.filter((t) => t.status === "Pending").length;

  function evidence(status: string, verifiedAt: Date | null) {
    if (verifiedAt) return <Badge tone="ok">Verified</Badge>;
    if (status === "Requested") return <Badge tone="warn">Submitted · in review</Badge>;
    if (status === "Milestone met") return <Badge tone="info">Submitted</Badge>;
    return <Badge tone="neutral">Not yet due</Badge>;
  }

  const ordered = [...tranches].sort((a, b) => {
    const rank = (t: typeof a) => (t.verifiedAt ? 1 : t.status === "Pending" ? 2 : 0);
    return rank(a) - rank(b) || (a.targetDate?.getTime() ?? 0) - (b.targetDate?.getTime() ?? 0);
  });

  return (
    <>
      <PageHeader
        title="Milestones & Verification"
        subtitle="Delivery milestones evidenced by grantees and independently verified before the linked tranche is released."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Milestones verified" value={verified} tone="ok" />
        <StatCard label="Evidence in review" value={awaiting} tone="warn" />
        <StatCard label="Upcoming" value={upcoming} />
        <StatCard label="On-time verification" value="92%" sub="last 12 months" tone="ok" />
      </div>

      <Panel title="Milestone verification log">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy/10">
                <th className="th">Grantee</th><th className="th">Milestone</th><th className="th">Due</th>
                <th className="th">Evidence</th><th className="th">Verified</th><th className="th">Tranche released</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((t) => (
                <tr key={t.id} className="border-b border-navy/5 last:border-0">
                  <td className="td font-medium text-navy-700">{t.applicant.name}</td>
                  <td className="td">{t.milestone}</td>
                  <td className="td text-ink-muted">{t.targetDate ? fmtDate(t.targetDate) : "—"}</td>
                  <td className="td">{evidence(t.status, t.verifiedAt)}</td>
                  <td className="td text-ink-muted">{t.verifiedAt ? fmtDate(t.verifiedAt) : "—"}</td>
                  <td className="td">{t.status === "Disbursed" ? <span className="text-emerald-700">{eur(t.amountEur)} released</span> : <span className="text-ink-muted">{eur(t.amountEur)} held</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-muted">Verification separates documented delivery from self-reported progress; only verified milestones unlock the next tranche.</p>
      </Panel>
    </>
  );
}
