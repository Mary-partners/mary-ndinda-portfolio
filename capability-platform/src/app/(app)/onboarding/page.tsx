import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canInOrg } from "@/lib/tenancy/access";
import { getOnboarding, ONBOARDING_STEPS, LAST_STEP, isOnboardingDone } from "@/lib/onboarding";
import { MODULES, enabledModuleSet } from "@/lib/tenancy/modules";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "@/lib/tenancy/roles";
import { saveProfileAction, saveModulesAction, onboardingInviteAction, skipTeamAction, createProgrammeAction, finishOnboardingAction } from "@/app/actions/onboarding";
import { CheckCircle2, Check, ArrowRight, ArrowLeft, UserPlus } from "lucide-react";

export const dynamic = "force-dynamic";

const CURRENCIES = ["USD", "KES", "EUR", "GBP", "NGN", "ZAR", "GHS", "RWF"];
const LOCALES = [["en", "English"], ["fr", "French"]];

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string; invited?: string; error?: string }> }) {
  const user = await requireUser();
  if (!user.activeOrgId) redirect("/overview");
  const orgId = user.activeOrgId;
  if (!canInOrg(user, orgId, "org_settings", "update")) redirect("/overview");

  const org = await getOnboarding(orgId);
  if (!org) redirect("/overview");

  const { step, invited, error } = await searchParams;
  const progress = Math.min(org.onboardingStep, LAST_STEP);
  // Done already, and not explicitly revisiting a step: go to the workspace.
  if (isOnboardingDone(org.onboardingStep) && step === undefined) redirect("/overview");
  const requested = step !== undefined ? parseInt(step, 10) : progress;
  const current = Math.max(0, Math.min(isNaN(requested) ? progress : requested, progress, LAST_STEP));
  const enabled = enabledModuleSet(org.entitlements);

  const back = current > 0 ? (
    <Link href={`/onboarding?step=${current - 1}`} className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-navy-700"><ArrowLeft className="h-4 w-4" /> Back</Link>
  ) : <span />;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-gold-700">Set up {org.name}</div>
      <h1 className="text-2xl font-semibold text-navy-700">Welcome. Let&apos;s configure your workspace.</h1>

      {/* stepper */}
      <ol className="mt-5 flex flex-wrap gap-2">
        {ONBOARDING_STEPS.map((s, i) => {
          const done = i < progress, isCur = i === current;
          return (
            <li key={s.key}>
              <Link href={`/onboarding?step=${i}`} aria-disabled={i > progress} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${isCur ? "border-navy-700 bg-navy-700/5 text-navy-700" : done ? "border-navy/15 text-navy-700" : "border-navy/10 text-ink-muted"} ${i > progress ? "pointer-events-none opacity-50" : ""}`}>
                <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold ${done ? "bg-ok text-white" : isCur ? "bg-navy-700 text-white" : "bg-navy/10 text-ink-muted"}`}>{done ? <Check className="h-3 w-3" /> : i + 1}</span>
                {s.title}
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 rounded-xl border border-navy/10 bg-white p-6 shadow-card sm:p-7">
        <h2 className="text-lg font-semibold text-navy-700">{ONBOARDING_STEPS[current].title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{ONBOARDING_STEPS[current].desc}</p>

        {/* STEP 0 — profile */}
        {current === 0 && (
          <form action={saveProfileAction} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="lbl" htmlFor="website">Website</label><input id="website" name="website" defaultValue={org.website ?? ""} className="input" placeholder="https://" /></div>
              <div><label className="lbl" htmlFor="countries">Countries of operation</label><input id="countries" name="countries" defaultValue={org.countries ?? ""} className="input" placeholder="e.g. Kenya, Nigeria" /></div>
              <div><label className="lbl" htmlFor="defaultCurrency">Default currency</label><select id="defaultCurrency" name="defaultCurrency" defaultValue={org.branding?.defaultCurrency ?? "USD"} className="input">{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label className="lbl" htmlFor="timezone">Time zone</label><input id="timezone" name="timezone" defaultValue={org.branding?.timezone ?? "Africa/Nairobi"} className="input" /></div>
              <div><label className="lbl" htmlFor="locale">Language</label><select id="locale" name="locale" defaultValue={org.branding?.locale ?? "en"} className="input">{LOCALES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              <div><label className="lbl" htmlFor="logoUrl">Logo URL <span className="font-normal text-ink-muted">(optional)</span></label><input id="logoUrl" name="logoUrl" defaultValue={org.branding?.logoUrl ?? ""} className="input" placeholder="https://" /></div>
              <div><label className="lbl" htmlFor="primaryColor">Primary colour</label><input id="primaryColor" name="primaryColor" type="text" defaultValue={org.branding?.primaryColor ?? "#10253f"} className="input" placeholder="#10253f" /></div>
              <div><label className="lbl" htmlFor="accentColor">Accent colour</label><input id="accentColor" name="accentColor" type="text" defaultValue={org.branding?.accentColor ?? "#b69a57"} className="input" placeholder="#b69a57" /></div>
            </div>
            <div className="flex items-center justify-between pt-1">{back}<button className="btn-next">Continue <ArrowRight className="h-4 w-4" /></button></div>
          </form>
        )}

        {/* STEP 1 — modules */}
        {current === 1 && (
          <form action={saveModulesAction} className="mt-5 space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {MODULES.map((m) => (
                <label key={m.key} className="flex items-center gap-2 rounded-lg border border-navy/10 px-3 py-2.5 text-sm text-navy-700">
                  <input type="checkbox" name="modules" value={m.key} defaultChecked={enabled.has(m.key)} className="h-4 w-4 accent-navy-700" /> {m.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-ink-muted">The management diagnostic (MCL Assess) is always available. You can change these later in Settings.</p>
            <div className="flex items-center justify-between pt-1">{back}<button className="btn-next">Continue <ArrowRight className="h-4 w-4" /></button></div>
          </form>
        )}

        {/* STEP 2 — team */}
        {current === 2 && (
          <div className="mt-5 space-y-4">
            {invited && <div className="flex items-center gap-2 rounded-lg border border-ok/30 bg-ok/5 px-3 py-2 text-sm text-ok"><CheckCircle2 className="h-4 w-4" /> Invitation created. Find the link on the Team page.</div>}
            {error === "member" && <div className="rounded-lg border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad">That person is already a member.</div>}
            {error === "pending" && <div className="rounded-lg border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad">There is already a pending invitation for that email.</div>}
            {error === "1" && <div className="rounded-lg border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad">Enter a valid email and role.</div>}
            <form action={onboardingInviteAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1"><label className="lbl" htmlFor="email">Colleague email</label><input id="email" name="email" type="email" className="input" placeholder="colleague@organisation.org" /></div>
              <div className="sm:w-60"><label className="lbl" htmlFor="role">Role</label><select id="role" name="role" className="input" defaultValue="PROGRAM_MANAGER">{ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></div>
              <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-navy/20 px-4 text-sm font-semibold text-navy-700 hover:bg-surface-muted"><UserPlus className="h-4 w-4" /> Invite</button>
            </form>
            <p className="text-xs text-ink-muted">{org._count.invitations} invitation(s) pending · {org._count.memberships} member(s). Manage anytime from the Team page.</p>
            <div className="flex items-center justify-between pt-1">{back}<form action={skipTeamAction}><button className="btn-next">Continue <ArrowRight className="h-4 w-4" /></button></form></div>
          </div>
        )}

        {/* STEP 3 — first programme */}
        {current === 3 && (
          <form action={createProgrammeAction} className="mt-5 space-y-4">
            {error === "1" && <div className="rounded-lg border border-bad/20 bg-bad/5 px-3 py-2 text-sm text-bad">A programme name is required.</div>}
            <div><label className="lbl" htmlFor="name">Programme name</label><input id="name" name="name" required className="input" placeholder="e.g. Accelerator Programme 2027" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="lbl" htmlFor="fundingPartner">Funder / sponsor <span className="font-normal text-ink-muted">(optional)</span></label><input id="fundingPartner" name="fundingPartner" className="input" /></div>
              <div><label className="lbl" htmlFor="geography">Geographic scope <span className="font-normal text-ink-muted">(optional)</span></label><input id="geography" name="geography" className="input" placeholder="e.g. East Africa" /></div>
              <div><label className="lbl" htmlFor="startDate">Start date <span className="font-normal text-ink-muted">(optional)</span></label><input id="startDate" name="startDate" type="date" className="input" /></div>
              <div><label className="lbl" htmlFor="endDate">End date <span className="font-normal text-ink-muted">(optional)</span></label><input id="endDate" name="endDate" type="date" className="input" /></div>
            </div>
            <div><label className="lbl" htmlFor="objectives">Objectives <span className="font-normal text-ink-muted">(optional)</span></label><textarea id="objectives" name="objectives" rows={3} className="input" placeholder="What this programme sets out to achieve." /></div>
            <div className="flex items-center justify-between pt-1">
              {back}
              <div className="flex items-center gap-3">
                <form action={finishOnboardingAction}><button className="text-sm font-medium text-ink-muted hover:text-navy-700">Skip &amp; finish</button></form>
                <button className="btn-next">Create &amp; finish <ArrowRight className="h-4 w-4" /></button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
