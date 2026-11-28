import crypto from "crypto";
import { prisma } from "./prisma";
import { MODULE_KEYS } from "./tenancy/modules";

// --- Platform super-admin: institutional customer management ------------------

export async function listInstitutions() {
  return prisma.organisation.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      subscription: true,
      entitlements: true,
      invitations: { where: { status: "pending" }, orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { memberships: true, companies: true, programmes: true } },
    },
  });
}

export interface CreateInstitutionInput {
  name: string;
  type: string;
  country?: string | null;
  adminEmail: string;
  modules: string[];
  plan?: string;
}

const INVITE_TTL_DAYS = 14;

// Creates the organisation, its subscription + module entitlements, and a pending
// ADMIN invitation. Returns the invite token so the caller can surface the link.
export async function createInstitution(input: CreateInstitutionInput, invitedById?: string | null) {
  const email = input.adminEmail.trim().toLowerCase();
  const org = await prisma.organisation.create({
    data: { name: input.name.trim(), type: input.type.trim(), country: input.country?.trim() || null },
  });
  await prisma.organisationSubscription.create({ data: { orgId: org.id, plan: input.plan || "pilot", status: "active" } });
  await prisma.moduleEntitlement.createMany({
    data: MODULE_KEYS.map((m) => ({ orgId: org.id, module: m, enabled: input.modules.includes(m) })),
  });
  const token = crypto.randomBytes(24).toString("hex");
  const invite = await prisma.invitation.create({
    data: {
      orgId: org.id, email, role: "ADMIN", token, status: "pending",
      invitedById: invitedById ?? null, expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 86400000),
    },
  });
  await prisma.auditLog.create({
    data: { userId: invitedById ?? null, orgId: org.id, entity: "Organisation", entityId: org.id, action: "institution.create", detail: `${input.name} (${email})` },
  });
  return { org, invite };
}

export async function setSubscriptionStatus(orgId: string, status: "active" | "suspended" | "archived", actorId?: string | null) {
  await prisma.organisationSubscription.upsert({
    where: { orgId }, create: { orgId, status }, update: { status },
  });
  await prisma.auditLog.create({ data: { userId: actorId ?? null, orgId, entity: "Organisation", entityId: orgId, action: `institution.${status}`, detail: null } });
}

export async function setModuleEntitlement(orgId: string, moduleKey: string, enabled: boolean) {
  await prisma.moduleEntitlement.upsert({
    where: { orgId_module: { orgId, module: moduleKey } },
    create: { orgId, module: moduleKey, enabled },
    update: { enabled },
  });
}

// --- Invitation acceptance (institutional admin / team) ----------------------

export type AcceptResult =
  | { ok: true; orgId: string }
  | { ok: false; reason: "invalid" | "expired" | "email_mismatch"; inviteEmail?: string };

export async function acceptInvitation(token: string, user: { id: string; email: string }): Promise<AcceptResult> {
  const invite = await prisma.invitation.findUnique({ where: { token } });
  if (!invite || invite.status !== "pending") return { ok: false, reason: "invalid" };
  if (invite.expiresAt < new Date()) {
    await prisma.invitation.update({ where: { id: invite.id }, data: { status: "expired" } });
    return { ok: false, reason: "expired" };
  }
  if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
    return { ok: false, reason: "email_mismatch", inviteEmail: invite.email };
  }
  await prisma.membership.upsert({
    where: { userId_orgId_role: { userId: user.id, orgId: invite.orgId, role: invite.role } },
    create: { userId: user.id, orgId: invite.orgId, role: invite.role },
    update: {},
  });
  await prisma.invitation.update({ where: { id: invite.id }, data: { status: "accepted", acceptedAt: new Date() } });
  await prisma.auditLog.create({ data: { userId: user.id, orgId: invite.orgId, entity: "Invitation", entityId: invite.id, action: "invitation.accept", detail: user.email } });
  return { ok: true, orgId: invite.orgId };
}

export async function getInvitationByToken(token: string) {
  return prisma.invitation.findUnique({ where: { token }, include: { org: true } });
}
