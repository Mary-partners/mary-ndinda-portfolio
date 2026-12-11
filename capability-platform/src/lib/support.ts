import { prisma } from "@/lib/prisma";

// The address shown to client organisations as the direct support contact.
export const SUPPORT_EMAIL = "mary@managementcapitallab.com";

export const SUPPORT_STATUSES = ["Open", "Answered", "Closed"] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export async function createSupportRequest(input: {
  orgId: string;
  userId?: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  return prisma.supportRequest.create({ data: { ...input } });
}

// Requests raised inside one organisation (what that org's admin sees).
export async function listOrgRequests(orgId: string) {
  return prisma.supportRequest.findMany({ where: { orgId }, orderBy: { createdAt: "desc" } });
}

// Every request across all organisations, with the organisation name resolved
// (what a platform administrator sees).
export async function listAllRequests() {
  const rows = await prisma.supportRequest.findMany({ orderBy: { createdAt: "desc" } });
  const orgIds = [...new Set(rows.map((r) => r.orgId))];
  const orgs = await prisma.organisation.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } });
  const nameById = new Map(orgs.map((o) => [o.id, o.name]));
  return rows.map((r) => ({ ...r, orgName: nameById.get(r.orgId) ?? "Unknown organisation" }));
}

export async function setSupportStatus(id: string, status: SupportStatus) {
  return prisma.supportRequest.update({ where: { id }, data: { status } });
}
