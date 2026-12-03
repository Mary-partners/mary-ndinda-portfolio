import { prisma } from "./prisma";

// Read-only data access for the grant-fund portfolio workspace.

export function eur(n: number): string {
  if (n >= 1_000_000) return `€${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}m`;
  if (n >= 1_000) return `€${Math.round(n / 1_000)}k`;
  return `€${n}`;
}

export async function getActiveCall(orgId: string) {
  return prisma.call.findFirst({ where: { orgId }, orderBy: { createdAt: "desc" } });
}

export async function listApplications(orgId: string) {
  return prisma.application.findMany({
    where: { orgId },
    include: { applicant: true, call: { select: { code: true } } },
    orderBy: [{ score: "desc" }, { createdAt: "asc" }],
  });
}

export async function listGrants(orgId: string) {
  return prisma.grant.findMany({
    where: { orgId },
    include: { applicant: true, tranches: { orderBy: { number: "asc" } } },
    orderBy: { amountEur: "desc" },
  });
}

export async function listTranches(orgId: string) {
  const grants = await listGrants(orgId);
  return grants.flatMap((g) => g.tranches.map((t) => ({ ...t, grant: g, applicant: g.applicant })));
}

export async function listIndicators(orgId: string) {
  return prisma.resultIndicator.findMany({ where: { orgId }, orderBy: { createdAt: "asc" } });
}

export async function listRisks(orgId: string) {
  const order = { High: 0, Medium: 1, Low: 2 } as Record<string, number>;
  const rows = await prisma.fundRisk.findMany({ where: { orgId } });
  return rows.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3));
}

const AWARDED = new Set(["Contracting", "Active", "Completed", "Suspended"]);

export async function fundOverview(orgId: string) {
  const [call, apps, grants, indicators, risks] = await Promise.all([
    getActiveCall(orgId),
    listApplications(orgId),
    listGrants(orgId),
    listIndicators(orgId),
    listRisks(orgId),
  ]);

  const committed = grants.filter((g) => AWARDED.has(g.status)).reduce((s, g) => s + g.amountEur, 0);
  const tranches = grants.flatMap((g) => g.tranches);
  const disbursed = tranches.filter((t) => t.status === "Disbursed").reduce((s, t) => s + t.amountEur, 0);
  const awaitingApproval = grants.flatMap((g) =>
    g.tranches.filter((t) => t.status === "Requested").map((t) => ({ ...t, applicantName: g.applicant.name })),
  );
  const pipelineValue = apps.filter((a) => a.stage !== "Declined" && a.eligibility !== "Ineligible").reduce((s, a) => s + (a.requestedEur ?? 0), 0);

  // Pipeline funnel
  const received = apps.length;
  const eligible = apps.filter((a) => a.eligibility === "Eligible").length;
  const assessed = apps.filter((a) => a.score != null).length;
  const shortlisted = apps.filter((a) => ["Shortlisted", "Due diligence", "Recommended", "Approved"].includes(a.stage)).length;
  const awarded = grants.filter((g) => AWARDED.has(g.status)).length;

  // By sector (committed € among awarded)
  const bySector: Record<string, number> = {};
  for (const g of grants.filter((x) => AWARDED.has(x.status))) bySector[g.applicant.sector] = (bySector[g.applicant.sector] ?? 0) + g.amountEur;

  const awardedApplicants = grants.filter((g) => AWARDED.has(g.status)).map((g) => g.applicant);
  const womanLed = awardedApplicants.filter((a) => a.womanLed).length;
  const youthLed = awardedApplicants.filter((a) => a.youthLed).length;

  const openRisks = risks.filter((r) => r.status !== "Closed").length;
  const highRisks = risks.filter((r) => r.severity === "High" && r.status !== "Closed").length;
  const integrityFlags = apps.filter((a) => a.ddStatus === "Flag raised").length;

  return {
    call, committed, disbursed, pipelineValue, awaitingApproval,
    funnel: { received, eligible, assessed, shortlisted, awarded },
    bySector, womanLed, youthLed, awardedCount: awarded,
    openRisks, highRisks, integrityFlags, indicators,
    countries: new Set(awardedApplicants.map((a) => a.country)).size,
  };
}
