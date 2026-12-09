import { prisma } from "./prisma";

// Read model for the per-company data room: a requirement checklist, the
// documents uploaded against it, and completeness.

export function fmtSize(bytes: number): string {
  if (!bytes) return "—";
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

export const DOC_STATUSES = ["Submitted", "Under review", "Accepted", "Needs update"] as const;
export const DEFAULT_CATEGORIES = ["Financial", "Legal", "Governance", "Commercial", "Impact"];

export async function listRequirements(orgId: string) {
  return prisma.dataRoomRequirement.findMany({ where: { orgId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}

export async function listDocuments(orgId: string, companyId: string) {
  return prisma.dataRoomDocument.findMany({ where: { orgId, companyId }, orderBy: { createdAt: "desc" } });
}

export async function companyDataRoom(orgId: string, companyId: string) {
  const [requirements, documents] = await Promise.all([listRequirements(orgId), listDocuments(orgId, companyId)]);

  // Match documents to requirements; a requirement is "provided" if an Accepted
  // or Submitted/Under-review doc points at it.
  const byReq = new Map<string, typeof documents>();
  for (const d of documents) {
    if (!d.requirementId) continue;
    const arr = byReq.get(d.requirementId) ?? [];
    arr.push(d);
    byReq.set(d.requirementId, arr);
  }

  const checklist = requirements.map((r) => {
    const docs = byReq.get(r.id) ?? [];
    const accepted = docs.some((d) => d.status === "Accepted");
    const provided = docs.length > 0;
    const state = accepted ? "Accepted" : provided ? (docs.some((d) => d.status === "Needs update") ? "Needs update" : "In review") : "Missing";
    return { requirement: r, docs, provided, accepted, state };
  });

  const requiredItems = requirements.filter((r) => r.required);
  const requiredProvided = checklist.filter((c) => c.requirement.required && c.provided).length;
  const requiredAccepted = checklist.filter((c) => c.requirement.required && c.accepted).length;
  const missing = checklist.filter((c) => c.requirement.required && !c.provided).map((c) => c.requirement);
  const completeness = requiredItems.length ? Math.round((requiredProvided / requiredItems.length) * 100) : 0;
  const acceptedPct = requiredItems.length ? Math.round((requiredAccepted / requiredItems.length) * 100) : 0;

  const unmatched = documents.filter((d) => !d.requirementId);

  return {
    requirements, documents, checklist, unmatched, missing,
    stats: {
      documents: documents.length,
      requiredItems: requiredItems.length,
      requiredProvided, requiredAccepted,
      completeness, acceptedPct,
      underReview: documents.filter((d) => d.status === "Under review" || d.status === "Submitted").length,
    },
  };
}

// Portfolio-wide: completeness per company (for the roll-up / filters, later).
export async function portfolioDataRoom(orgId: string) {
  const [companies, requirements, documents] = await Promise.all([
    prisma.company.findMany({ where: { orgId }, select: { id: true, legalName: true, tradingName: true } }),
    listRequirements(orgId),
    prisma.dataRoomDocument.findMany({ where: { orgId }, select: { companyId: true, requirementId: true } }),
  ]);
  const requiredIds = new Set(requirements.filter((r) => r.required).map((r) => r.id));
  return companies.map((c) => {
    const reqProvided = new Set(documents.filter((d) => d.companyId === c.id && d.requirementId && requiredIds.has(d.requirementId)).map((d) => d.requirementId));
    const completeness = requiredIds.size ? Math.round((reqProvided.size / requiredIds.size) * 100) : 0;
    return { company: c, completeness, provided: reqProvided.size, required: requiredIds.size };
  });
}
