import crypto from "crypto";
import { prisma } from "./prisma";

// Shared invitation primitives, used by both institutional onboarding
// (institutions.ts) and in-org team management (team.ts) so TTL / token / shape
// stay in one place.

export const INVITE_TTL_DAYS = 14;

export function newInviteToken() {
  return crypto.randomBytes(24).toString("hex");
}

export async function createInvitation(orgId: string, email: string, role: string, invitedById?: string | null) {
  return prisma.invitation.create({
    data: {
      orgId,
      email: email.trim().toLowerCase(),
      role,
      token: newInviteToken(),
      status: "pending",
      invitedById: invitedById ?? null,
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 86400000),
    },
  });
}

export async function findPendingInvite(orgId: string, email: string) {
  return prisma.invitation.findFirst({ where: { orgId, email: email.trim().toLowerCase(), status: "pending" } });
}

// Is the email already an active member (any role) of this org?
export async function isOrgMemberEmail(orgId: string, email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true } });
  if (!user) return false;
  const membership = await prisma.membership.findFirst({ where: { orgId, userId: user.id }, select: { id: true } });
  return Boolean(membership);
}
