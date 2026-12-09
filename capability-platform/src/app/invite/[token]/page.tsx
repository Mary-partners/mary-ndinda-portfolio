import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getInvitationByToken } from "@/lib/institutions";
import { acceptInvitationAction, acceptInvitationSignup } from "@/app/actions/institutions";
import { ROLE_LABELS, type Role } from "@/lib/tenancy/roles";
import { Gauge, ArrowRight, AlertCircle, Building2, ClipboardCheck, BarChart3, ShieldCheck, Send } from "lucide-react";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-700 text-gold shadow-sm"><Gauge className="h-5 w-5" /></span>
          <div className="leading-tight"><div className="text-sm font-semibold text-navy-700">Management Capital Lab</div><div className="text-[11px] text-ink-muted">Institutional invitation</div></div>
        </div>
        <div className="overflow-hidden rounded-xl border border-navy/10 bg-white shadow-card">
          <div className="h-1.5 bg-gradient-to-r from-gold-300 via-gold to-gold-600" />
          <div className="p-6 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

const ERRORS: Record<string, string> = {
  invalid: "This invitation is no longer valid.",
  expired: "This invitation has expired. Ask your administrator to send a new one.",
  email_mismatch: "You are signed in with a different email than this invitation.",
  exists: "An account with this email already exists. Please sign in to accept.",
  form: "Enter your name and a password of at least 8 characters.",
};

const BENEFITS = [
  { icon: Building2, title: "Onboard your portfolio", body: "Add the companies you support or invest in, in one private workspace." },
  { icon: Send, title: "Invite them to self-assess", body: "Each business completes the management-practices diagnostic themselves, through a link you send." },
  { icon: BarChart3, title: "See scored reports & insights", body: "Capability by practice, a 0–100 Management Capital Index, and portfolio-level trends." },
  { icon: ShieldCheck, title: "Your data stays private", body: "Everything in your workspace is visible only to your team and isolated from other organisations." },
];

const PRACTICES = ["Financial management", "Governance", "Strategy", "Operations", "Leadership", "Growth readiness"];

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const { error } = await searchParams;
  const invite = await getInvitationByToken(token);
  const user = await getCurrentUser();

  if (!invite || invite.status === "revoked") {
    return <Shell><h1 className="text-lg font-semibold text-navy-700">Invitation not found</h1><p className="mt-2 text-sm text-ink-muted">This link is invalid or has been revoked.</p></Shell>;
  }
  if (invite.status === "accepted") {
    return <Shell><h1 className="text-lg font-semibold text-navy-700">Already accepted</h1><p className="mt-2 text-sm text-ink-muted">This invitation to <span className="font-medium text-navy-700">{invite.org.name}</span> has already been accepted. <Link href="/login" className="font-medium text-gold-700 hover:underline">Sign in</Link>.</p></Shell>;
  }
  if (invite.status === "expired" || invite.expiresAt < new Date()) {
    return <Shell><h1 className="text-lg font-semibold text-navy-700">Invitation expired</h1><p className="mt-2 text-sm text-ink-muted">Ask your administrator to send a new invitation to {invite.email}.</p></Shell>;
  }

  const roleLabel = ROLE_LABELS[invite.role as Role] ?? invite.role;
  const msg = error ? ERRORS[error] ?? "Something went wrong." : null;

  const formCard = (
    <div className="overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-card">
      <div className="h-1.5 bg-gradient-to-r from-gold-300 via-gold to-gold-600" />
      <div className="p-6 sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/15 text-gold-700"><Building2 className="h-5 w-5" /></span>
        <h1 className="mt-3 text-lg font-semibold text-navy-700">Join {invite.org.name}</h1>
        <p className="mt-1.5 text-sm text-ink-muted">You have been invited to join the <span className="font-medium text-navy-700">{invite.org.name}</span> workspace as <span className="font-medium text-navy-700">{roleLabel}</span>, for <span className="font-medium text-navy-700">{invite.email}</span>.</p>

        {msg && <div className="mt-4 flex items-start gap-2 rounded-xl border border-bad/20 bg-bad/5 px-3 py-2.5 text-sm text-bad"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{msg}</span></div>}

        {user ? (
          user.email.toLowerCase() === invite.email.toLowerCase() ? (
            <form action={acceptInvitationAction} className="mt-5">
              <input type="hidden" name="token" value={token} />
              <button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold text-sm font-semibold text-navy-900 hover:bg-gold-600 hover:text-white">Accept invitation <ArrowRight className="h-4 w-4" /></button>
            </form>
          ) : (
            <p className="mt-5 text-sm text-ink-muted">You are signed in as <span className="font-medium text-navy-700">{user.email}</span>, but this invitation is for {invite.email}. <Link href="/login" className="font-medium text-gold-700 hover:underline">Sign in with the right account</Link>.</p>
          )
        ) : (
          <>
            <form action={acceptInvitationSignup} className="mt-5 space-y-3">
              <input type="hidden" name="token" value={token} />
              <div>
                <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="name">Your name</label>
                <input id="name" name="name" required className="input" placeholder="e.g. Mary Ndinda" autoComplete="name" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-navy-700">Email</label>
                <input value={invite.email} disabled className="input bg-surface-muted text-ink-muted" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="password">Choose a password</label>
                <input id="password" name="password" type="password" required minLength={8} className="input" placeholder="At least 8 characters" autoComplete="new-password" />
              </div>
              <button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold text-sm font-semibold text-navy-900 hover:bg-gold-600 hover:text-white">Create account &amp; accept <ArrowRight className="h-4 w-4" /></button>
            </form>
            <p className="mt-3 text-center text-xs text-ink-muted">Already have an account with {invite.email}? <Link href="/login" className="font-medium text-gold-700 hover:underline">Sign in</Link>, then reopen this link.</p>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-muted px-5 py-10 lg:py-16">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        {/* Context panel */}
        <div className="order-2 lg:order-1">
          <div className="mb-6 flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-700 text-gold shadow-sm"><Gauge className="h-5 w-5" /></span>
            <div className="leading-tight"><div className="text-sm font-semibold text-navy-700">Management Capital Lab</div><div className="text-[11px] text-ink-muted">You have been invited</div></div>
          </div>
          <h2 className="text-2xl font-semibold leading-tight text-navy-700 sm:text-3xl">See how well the businesses you back are managed.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
            Management Capital Lab is a private workspace for enterprise-support and investment teams. You invite the
            companies in your portfolio to complete a short management-practices diagnostic, and see where each one is
            strong, where it needs help, and how the portfolio is doing overall.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="rounded-xl border border-navy/10 bg-white/70 p-4">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold/15 text-gold-700"><Icon className="h-4 w-4" /></span>
                  <div className="mt-2.5 text-sm font-semibold text-navy-700">{b.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{b.body}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted"><ClipboardCheck className="h-3.5 w-3.5 text-gold-700" /> Six management practices measured</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRACTICES.map((p) => (
                <span key={p} className="rounded-full border border-navy/10 bg-white px-2.5 py-1 text-xs text-navy-700">{p}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Accept form */}
        <div className="order-1 w-full max-w-md justify-self-center lg:order-2 lg:justify-self-end">{formCard}</div>
      </div>
    </div>
  );
}
