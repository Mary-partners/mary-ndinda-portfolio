import { requireUser } from "@/lib/auth";
import { PageHeader, Panel, StatCard } from "@/components/ui/Page";
import { FileText, Download, Database, ShieldCheck, Globe } from "lucide-react";

export const dynamic = "force-dynamic";

const REPORTS = [
  { title: "Quarterly portfolio report", desc: "Pipeline, commitments, disbursement, milestone delivery and risk, for NDF and the Steering Committee." },
  { title: "Donor / LP results report", desc: "Outcomes against the results framework with SDG, gender and youth disaggregation." },
  { title: "Financial & disbursement statement", desc: "Grant ledgers, tranche reconciliation and segregation-of-funds position." },
  { title: "Investment Committee pack", desc: "Assessment summaries, due-diligence findings and funding recommendations per call." },
  { title: "Integrity & compliance log", desc: "Counterparty screening, sanctions checks and integrity DD outcomes for audit." },
  { title: "MEL & learning brief", desc: "Portfolio-level learning, adaptive management notes and case studies." },
];

const DATA = [
  { icon: Database, title: "One source of truth", body: "Calls, applications, grants, tranches, milestones and results in one data model, exportable for audit." },
  { icon: ShieldCheck, title: "Full audit trail", body: "Every screening, verification and disbursement decision is time-stamped and attributable." },
  { icon: Globe, title: "Nordic approach & brand", body: "Reporting carries one CICF identity and the appropriate Fund and donor visibility." },
];

export default async function ReportsPage() {
  await requireUser();
  return (
    <>
      <PageHeader
        title="Reports & Data"
        subtitle="Robust data management and reporting underpin the whole portfolio, supporting NDF oversight, donor accountability and audit."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {DATA.map((d) => {
          const Icon = d.icon;
          return (
            <div key={d.title} className="card p-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-700 text-gold"><Icon className="h-5 w-5" /></span>
              <div className="mt-3 text-sm font-semibold text-navy-700">{d.title}</div>
              <p className="mt-1 text-xs text-ink-muted">{d.body}</p>
            </div>
          );
        })}
      </div>

      <Panel title="Standard reports">
        <ul className="divide-y divide-navy/8">
          {REPORTS.map((r) => (
            <li key={r.title} className="flex items-center justify-between gap-4 py-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-gold/15 text-gold-700"><FileText className="h-4 w-4" /></span>
                <div>
                  <div className="text-sm font-medium text-navy-700">{r.title}</div>
                  <div className="text-xs text-ink-muted">{r.desc}</div>
                </div>
              </div>
              <span className="btn-outline inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs"><Download className="h-3.5 w-3.5" /> PDF / Excel</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
