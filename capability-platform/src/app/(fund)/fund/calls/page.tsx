import { requireUser } from "@/lib/auth";
import { getActiveCall, listApplications, eur } from "@/lib/fund";
import { PageHeader, StatCard, Panel } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

function eligBadge(e: string) {
  return <Badge tone={e === "Eligible" ? "ok" : e === "Ineligible" ? "bad" : "neutral"}>{e}</Badge>;
}
function stageBadge(s: string) {
  const tone = s === "Approved" ? "ok" : s === "Declined" ? "bad" : s === "Due diligence" ? "info" : s === "Shortlisted" || s === "Recommended" ? "gold" : "neutral";
  return <Badge tone={tone as never}>{s}</Badge>;
}

export default async function CallsPage() {
  const user = await requireUser();
  const [call, apps] = await Promise.all([getActiveCall(user.activeOrgId), listApplications(user.activeOrgId)]);
  const eligible = apps.filter((a) => a.eligibility === "Eligible").length;
  const womenYouth = apps.filter((a) => a.applicant.womanLed || a.applicant.youthLed).length;

  return (
    <>
      <PageHeader
        title="Calls & Applications"
        subtitle="Open, competitive Calls for Proposals with structured intake, eligibility screening and scored assessment."
        actions={<Badge tone="gold">{call?.status ?? "—"}</Badge>}
      />

      {call && (
        <Panel className="mb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-base font-semibold text-navy-700">{call.name}</div>
              <div className="mt-1 text-sm text-ink-muted">{call.code} · {call.geography} · {call.sector}</div>
              <p className="mt-2 max-w-3xl text-sm text-ink">{call.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Envelope" value={eur(call.budgetEur)} />
              <StatCard label="Target grants" value={call.targetGrants} />
              <StatCard label="Opened" value={call.opensAt ? fmtDate(call.opensAt) : "—"} />
              <StatCard label="Closed" value={call.closesAt ? fmtDate(call.closesAt) : "—"} />
            </div>
          </div>
        </Panel>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Applications received" value={apps.length} tone="gold" />
        <StatCard label="Eligible" value={eligible} sub={`${apps.length - eligible} screened out`} />
        <StatCard label="Scored & assessed" value={apps.filter((a) => a.score != null).length} />
        <StatCard label="Women / youth-led" value={womenYouth} sub="cross-cutting priorities" tone="ok" />
      </div>

      <Panel title="Application pipeline">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy/10">
                <th className="th">Innovator</th><th className="th">Sector</th><th className="th">Country</th>
                <th className="th">Eligibility</th><th className="th">Score</th><th className="th">Integrity DD</th>
                <th className="th">Requested</th><th className="th">Stage</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} className="border-b border-navy/5 last:border-0">
                  <td className="td">
                    <div className="font-medium text-navy-700">{a.applicant.name}</div>
                    <div className="flex gap-1.5 pt-1">
                      {a.applicant.womanLed && <Badge tone="info">Women-led</Badge>}
                      {a.applicant.youthLed && <Badge tone="info">Youth-led</Badge>}
                    </div>
                  </td>
                  <td className="td">{a.applicant.sector}</td>
                  <td className="td">{a.applicant.country}</td>
                  <td className="td">{eligBadge(a.eligibility)}</td>
                  <td className="td font-semibold text-navy-700">{a.score ?? "—"}</td>
                  <td className="td">
                    <Badge tone={a.ddStatus === "Cleared" ? "ok" : a.ddStatus === "Flag raised" ? "bad" : a.ddStatus === "In progress" ? "info" : "neutral"}>{a.ddStatus}</Badge>
                  </td>
                  <td className="td">{a.requestedEur ? eur(a.requestedEur) : "—"}</td>
                  <td className="td">{stageBadge(a.stage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-muted">Assessment materials and recommendations are prepared for the Investment Committee; selection and the funding decision rest with NDF.</p>
      </Panel>
    </>
  );
}
