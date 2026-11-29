import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOrgTeam } from "@/lib/team";
import { canInOrg } from "@/lib/tenancy/access";
import { ROLE_LABELS, ASSIGNABLE_ROLES, type Role } from "@/lib/tenancy/roles";
import { inviteTeamMemberAction, revokeInviteAction, removeMemberAction } from "@/app/actions/team";
import { PageHeader, Panel } from "@/components/ui/Page";
import { fmtDate } from "@/lib/utils";
import { CheckCircle2, UserPlus, Link2, X } from "lucide-react";

export const dynamic = "force-dynamic";
const SITE = "https://www.managementcapitallab.com/platform";

const ERRORS: Record<string, string> = {
  "1": "Enter a valid email and choose a role.",
  forbidden: "You do not have permission to manage this team.",
  member: "That person is already a member of this organisation.",
  pending: "There is already a pending invitation for that email.",
  lastadmin: "You cannot remove the last administrator of the organisation.",
};

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ invited?: string; error?: string }> }) {
  const user = await requireUser();
  if (!user.activeOrgId) redirect("/overview");
  const orgId = user.activeOrgId;
  // Team management is restricted; only roles with team:read may view the roster.
  if (!canInOrg(user, orgId, "team", "read")) redirect("/overview");

  const orgName = user.memberships.find((m) => m.orgId === orgId)?.orgName ?? "Your organisation";
  const { members, invites } = await getOrgTeam(orgId);
  const canManage = canInOrg(user, orgId, "team", "create");
  const { invited, error } = await searchParams;
  const errorMsg = error ? ERRORS[error] ?? "Something went wrong." : null;

  return (
    <>
      <PageHeader title="Team" subtitle={`People with access to the ${orgName} workspace. Invite colleagues and assign their role.`} />

      {invited && <div className="mb-4 flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/5 px-3 py-2.5 text-sm text-ok"><CheckCircle2 className="h-4 w-4" /> Invitation created. Share the link below with your colleague.</div>}
      {errorMsg && <div className="mb-4 rounded-xl border border-bad/20 bg-bad/5 px-3 py-2.5 text-sm text-bad">{errorMsg}</div>}

      {canManage && (
        <Panel title="Invite a team member" className="mb-5">
          <form action={inviteTeamMemberAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" required className="input" placeholder="colleague@organisation.org" />
            </div>
            <div className="sm:w-64">
              <label className="mb-1.5 block text-xs font-medium text-navy-700" htmlFor="role">Role</label>
              <select id="role" name="role" className="input" defaultValue="PROGRAM_MANAGER">
                {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
            <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-semibold text-navy-900 hover:bg-gold-600 hover:text-white"><UserPlus className="h-4 w-4" /> Invite</button>
          </form>
        </Panel>
      )}

      <Panel title="Members" actions={<span className="text-xs text-ink-muted">{members.length}</span>}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-navy/10"><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th>{canManage && <th className="th"></th>}</tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b border-navy/5 last:border-0">
                  <td className="td font-medium text-navy-700">{m.user.name}{m.userId === user.id && <span className="ml-1.5 text-[11px] text-ink-muted">(you)</span>}</td>
                  <td className="td text-ink-muted">{m.user.email}</td>
                  <td className="td text-ink-muted">{ROLE_LABELS[m.role as Role] ?? m.role}</td>
                  {canManage && (
                    <td className="td text-right">
                      {m.userId !== user.id && (
                        <form action={removeMemberAction}>
                          <input type="hidden" name="userId" value={m.userId} />
                          <input type="hidden" name="role" value={m.role} />
                          <button className="inline-flex items-center gap-1 text-xs font-medium text-bad hover:underline"><X className="h-3.5 w-3.5" /> Remove</button>
                        </form>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {invites.length > 0 && (
        <Panel title="Pending invitations" className="mt-5" actions={<span className="text-xs text-ink-muted">{invites.length}</span>}>
          <div className="space-y-3">
            {invites.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy/10 p-3">
                <div className="min-w-0 text-xs">
                  <div className="text-navy-700"><span className="font-medium">{i.email}</span> · {ROLE_LABELS[i.role as Role] ?? i.role} · invited {fmtDate(i.createdAt)}</div>
                  {/* The invite token is a secret: only show the shareable link to managers. */}
                  {canManage && <div className="mt-0.5 flex items-center gap-1 truncate text-ink-muted"><Link2 className="h-3.5 w-3.5 shrink-0" /> {SITE}/invite/{i.token}</div>}
                </div>
                {canManage && (
                  <form action={revokeInviteAction}>
                    <input type="hidden" name="inviteId" value={i.id} />
                    <button className="inline-flex items-center gap-1 rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted">Revoke</button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </Panel>
      )}
    </>
  );
}
