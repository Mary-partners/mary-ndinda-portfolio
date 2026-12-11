import { requireUser } from "@/lib/auth";
import { submitSupportRequest, updateSupportStatus } from "@/app/actions/support";
import { listOrgRequests, listAllRequests, SUPPORT_EMAIL, SUPPORT_STATUSES } from "@/lib/support";
import { PageHeader, Panel, EmptyState } from "@/components/ui/Page";
import { Badge } from "@/components/ui/Badge";
import { fmtDate } from "@/lib/utils";
import { LifeBuoy, Mail, Send, CheckCircle2, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_TONE: Record<string, "warn" | "ok" | "neutral"> = { Open: "warn", Answered: "ok", Closed: "neutral" };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const user = await requireUser();
  const { sent, error } = await searchParams;

  // ---- Platform administrator: triage every organisation's requests ----
  if (user.isPlatformAdmin) {
    const all = await listAllRequests();
    const open = all.filter((r) => r.status === "Open").length;
    return (
      <>
        <PageHeader title="Support requests" subtitle={`${all.length} total · ${open} open. Requests raised by client organisations from inside their workspace.`} />
        {all.length === 0 ? (
          <EmptyState title="No support requests yet" description="When a client writes to support from their workspace, it appears here." />
        ) : (
          <Panel>
            <div className="divide-y divide-navy/10">
              {all.map((r) => (
                <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-navy-700">{r.subject}</span>
                        <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{r.status}</Badge>
                      </div>
                      <div className="mt-0.5 text-xs text-ink-muted">
                        {r.orgName} · {r.name} &lt;{r.email}&gt; · {fmtDate(r.createdAt)}
                      </div>
                    </div>
                    <form action={updateSupportStatus} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={r.id} />
                      <select name="status" defaultValue={r.status} className="rounded-lg border border-navy/15 bg-white px-2 py-1 text-xs text-navy-700">
                        {SUPPORT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <button className="btn-ghost px-2 py-1 text-xs">Update</button>
                    </form>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{r.message}</p>
                </div>
              ))}
            </div>
          </Panel>
        )}
      </>
    );
  }

  // ---- Client organisation: contact + submit + own history ----
  const mine = await listOrgRequests(user.activeOrgId);
  return (
    <>
      <PageHeader title="Help & support" subtitle="Questions, a problem, or a change you'd like? Write to the Management Capital Lab team here." />

      {sent && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-ok/25 bg-ok/5 px-4 py-3 text-sm text-ok">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your request has been sent to the support team. We&apos;ll be in touch by email. You can track it below.</span>
        </div>
      )}
      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-bad/25 bg-bad/5 px-4 py-3 text-sm text-bad">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Please add both a subject and a message.</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Send a request">
          <form action={submitSupportRequest} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-navy-700">Subject</span>
              <input name="subject" required maxLength={200} placeholder="e.g. Add a new programme manager to our team"
                className="w-full rounded-xl border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy-800 outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-navy-700">How can we help?</span>
              <textarea name="message" required rows={6} maxLength={4000} placeholder="Describe what you need. Include the company or programme name if it helps."
                className="w-full rounded-xl border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy-800 outline-none focus:border-gold focus:ring-2 focus:ring-gold/20" />
            </label>
            <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-gold-600 hover:text-white">
              <Send className="h-4 w-4" /> Send to support
            </button>
            <p className="text-xs text-ink-muted">We&apos;ll reply to <span className="font-medium text-navy-700">{user.email}</span>.</p>
          </form>
        </Panel>

        <div className="space-y-5">
          <Panel title="Contact the team directly">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-700 text-gold"><LifeBuoy className="h-5 w-5" /></span>
              <div className="text-sm text-ink-muted">
                <p>Prefer email? Reach us anytime at:</p>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 inline-flex items-center gap-1.5 font-semibold text-gold-700 hover:underline">
                  <Mail className="h-4 w-4" /> {SUPPORT_EMAIL}
                </a>
              </div>
            </div>
          </Panel>
          <Panel title="What support can help with">
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>• Adding or removing people on your team, and their roles</li>
              <li>• Setting up programmes or onboarding companies</li>
              <li>• Questions about diagnostics, scores or reports</li>
              <li>• Anything that looks wrong, or a feature you&apos;d like</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Panel title="Your requests" className="mt-5">
        {mine.length === 0 ? (
          <p className="text-sm text-ink-muted">You haven&apos;t sent any support requests yet.</p>
        ) : (
          <div className="divide-y divide-navy/10">
            {mine.map((r) => (
              <div key={r.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-navy-700">{r.subject}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{r.status}</Badge>
                    <span className="text-xs text-ink-muted">{fmtDate(r.createdAt)}</span>
                  </div>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">{r.message}</p>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}
