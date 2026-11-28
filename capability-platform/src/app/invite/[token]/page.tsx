import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getInvitationByToken } from "@/lib/institutions";
import { acceptInvitationAction, acceptInvitationSignup } from "@/app/actions/institutions";
import { ROLE_LABELS, type Role } from "@/lib/tenancy/roles";
import { Gauge, ArrowRight, AlertCircle, Building2 } from "lucide-react";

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

  return (
    <Shell>
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/15 text-gold-700"><Building2 className="h-5 w-5" /></span>
      <h1 className="mt-3 text-lg font-semibold text-navy-700">Join {invite.org.name}</h1>
      <p className="mt-1.5 text-sm text-ink-muted">You have been invited to administer the <span className="font-medium text-navy-700">{invite.org.name}</span> workspace as <span className="font-medium text-navy-700">{roleLabel}</span>, for <span className="font-medium text-navy-700">{invite.email}</span>.</p>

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
    </Shell>
  );
}
