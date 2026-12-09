import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser, assertCompanyAccess } from "@/lib/auth";
import { requireModule } from "@/lib/tenancy/access";
import { companyDataRoom, listRequirements, fmtSize, DEFAULT_CATEGORIES } from "@/lib/dataroom";
import { uploadDocument } from "@/app/actions/dataroom";
import { PageHeader, StatCard, Panel, EmptyState } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/utils";
import { BASE_PATH } from "@/lib/constants";
import { FileText, Upload, ArrowLeft, FolderLock, Download } from "lucide-react";

export const dynamic = "force-dynamic";

const STATE_TONE: Record<string, "ok" | "info" | "warn" | "neutral" | "bad"> = {
  Accepted: "ok", "In review": "info", "Needs update": "warn", Missing: "bad",
  Submitted: "info", "Under review": "info",
};

export default async function DataRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  await requireModule(user, "portfolio");
  await assertCompanyAccess(id, user).catch(() => notFound());
  const company = await prisma.company.findUnique({ where: { id }, select: { legalName: true, tradingName: true, sector: true, country: true } });
  if (!company) notFound();

  const [dr, requirements] = await Promise.all([companyDataRoom(user.activeOrgId, id), listRequirements(user.activeOrgId)]);
  const name = company.tradingName || company.legalName;

  return (
    <>
      <div className="mb-2"><Link href={`/portfolio/${id}`} className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-navy-700"><ArrowLeft className="h-3.5 w-3.5" /> Back to {name}</Link></div>
      <PageHeader
        title={`${name} · Data Room`}
        subtitle="Confidential document room: the checklist each company must complete, uploads, review status and completeness, all in one place."
        actions={<Badge tone="gold">{dr.stats.completeness}% complete</Badge>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Completeness" value={`${dr.stats.completeness}%`} sub={`${dr.stats.requiredProvided} of ${dr.stats.requiredItems} required provided`} tone="gold" />
        <StatCard label="Accepted" value={`${dr.stats.acceptedPct}%`} sub={`${dr.stats.requiredAccepted} verified by your team`} tone="ok" />
        <StatCard label="Documents" value={dr.stats.documents} sub={`${dr.stats.underReview} awaiting review`} />
        <StatCard label="Missing required" value={dr.missing.length} tone={dr.missing.length ? "warn" : "ok"} sub={dr.missing.length ? "outstanding items" : "nothing outstanding"} />
      </div>

      {dr.missing.length > 0 && (
        <Panel title="Readiness check — still needed" className="mb-5">
          <div className="flex flex-wrap gap-2">
            {dr.missing.map((r) => (
              <span key={r.id} className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">{r.category}: {r.name}</span>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-muted">A rules-based check of the required checklist. An AI review (flagging incomplete or low-quality documents) is the next phase.</p>
        </Panel>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel title="Document checklist" className="lg:col-span-3">
          {dr.checklist.length === 0 ? (
            <EmptyState title="No checklist yet" description="Define the documents every company must provide, below." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-navy/10"><th className="th">Requirement</th><th className="th">Category</th><th className="th">Document</th><th className="th">Status</th></tr></thead>
                <tbody>
                  {dr.checklist.map((c) => (
                    <tr key={c.requirement.id} className="border-b border-navy/5 last:border-0">
                      <td className="td">
                        <div className="font-medium text-navy-700">{c.requirement.name}{c.requirement.required && <span className="ml-1 text-bad">*</span>}</div>
                        {c.requirement.description && <div className="text-xs text-ink-muted">{c.requirement.description}</div>}
                      </td>
                      <td className="td">{c.requirement.category}</td>
                      <td className="td">{c.docs[0] ? (c.docs[0].storageKey ? <a href={`${BASE_PATH}/api/dataroom/${c.docs[0].id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-navy-700 hover:text-gold-700"><FileText className="h-3.5 w-3.5 text-gold-700" />{c.docs[0].fileName}</a> : <span className="inline-flex items-center gap-1.5 text-navy-700"><FileText className="h-3.5 w-3.5 text-gold-700" />{c.docs[0].fileName}</span>) : <span className="text-ink-muted">—</span>}</td>
                      <td className="td"><Badge tone={STATE_TONE[c.state] ?? "neutral"}>{c.state}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-ink-muted"><span className="text-bad">*</span> required for a complete data room.</p>
        </Panel>

        <Panel title="All documents" className="lg:col-span-2">
          {dr.documents.length === 0 ? (
            <EmptyState title="No documents yet" description="Upload documents or invite the company to add theirs." />
          ) : (
            <ul className="space-y-2.5">
              {dr.documents.map((d) => (
                <li key={d.id} className="flex items-start justify-between gap-3 rounded-lg border border-navy/8 p-3">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold-700"><FileText className="h-4 w-4" /></span>
                    <div>
                      {d.storageKey ? <a href={`${BASE_PATH}/api/dataroom/${d.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:text-gold-700">{d.name} <Download className="h-3 w-3" /></a> : <div className="text-sm font-medium text-navy-700">{d.name}</div>}
                      <div className="text-xs text-ink-muted">{d.category} · {fmtSize(d.fileSize)} · {fmtDate(d.createdAt)}</div>
                    </div>
                  </div>
                  <Badge tone={STATE_TONE[d.status] ?? "neutral"}>{d.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Upload a document">
          <form action={uploadDocument} className="space-y-3">
            <input type="hidden" name="companyId" value={id} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-700">Against requirement</label>
                <select name="requirementId" className="input"><option value="">— unassigned —</option>{requirements.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-navy-700">Category</label>
                <select name="category" className="input">{DEFAULT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">Document name</label>
              <input name="name" className="input" placeholder="e.g. Audited financial statements FY2025" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-700">File</label>
              <input type="file" name="file" className="input py-1.5" />
            </div>
            <button className="btn-outline inline-flex items-center gap-1.5"><Upload className="h-4 w-4" /> Add document</button>
          </form>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted"><FolderLock className="h-3.5 w-3.5" /> Files are stored privately to your workspace. Secure file storage is being enabled; document tracking is live now.</p>
        </Panel>

        <Panel title="How the data room works">
          <ol className="ml-4 list-decimal space-y-2 text-sm text-ink-muted">
            <li>Your team defines the checklist of documents every company must provide.</li>
            <li>You or the company upload documents against each item.</li>
            <li>Your team reviews each one (Submitted → Under review → Accepted or Needs update).</li>
            <li>Completeness and the readiness check update automatically across the portfolio.</li>
            <li>Next: templates to hand companies, and an AI check that flags missing or weak documents.</li>
          </ol>
        </Panel>
      </div>
    </>
  );
}
