import { prisma } from "./prisma";
import { createInvitation } from "./invitations";

// Institutional team management (within one organisation).

export async function getOrgTeam(orgId: string) {
  const [members, invites] = await Promise.all([
    prisma.membership.findMany({
      where: { orgId },
      include: { user: { select: { id: true, name: true, email: true, title: true } } },
      orderBy: { role: "asc" },
    }),
    prisma.invitation.findMany({ where: { orgId, status: "pending" }, orderBy: { createdAt: "desc" } }),
  ]);
  return { members, invites };
}

export async function inviteTeamMember(orgId: string, email: string, role: string, invitedById?: string | null) {
  const invite = await createInvitation(orgId, email, role, invitedById);
  await prisma.auditLog.create({ data: { userId: invitedById ?? null, orgId, entity: "Invitation", entityId: invite.id, action: "team.invite", detail: `${invite.email} as ${role}` } });
  return invite;
}

// Count ADMIN memberships so the last administrator cannot be removed.
export async function adminCount(orgId: string) {
  return prisma.membership.count({ where: { orgId, role: "ADMIN" } });
}

export async function revokeInvite(orgId: string, inviteId: string, actorId?: string | null) {
  const res = await prisma.invitation.updateMany({ where: { id: inviteId, orgId, status: "pending" }, data: { status: "revoked" } });
  if (res.count) await prisma.auditLog.create({ data: { userId: actorId ?? null, orgId, entity: "Invitation", entityId: inviteId, action: "team.invite.revoke", detail: null } });
}

// Removes one membership row (a user may hold several roles in an org). Scoped to
// the org so a caller cannot remove a membership in another tenant.
export async function removeMember(orgId: string, userId: string, role: string, actorId?: string | null) {
  const res = await prisma.membership.deleteMany({ where: { orgId, userId, role } });
  if (res.count) await prisma.auditLog.create({ data: { userId: actorId ?? null, orgId, entity: "Membership", entityId: userId, action: "team.member.remove", detail: role } });
}
