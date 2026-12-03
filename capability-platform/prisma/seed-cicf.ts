// Fictional demo data for the CICF-style grant-fund portfolio workspace.
// Not real CICF / NDF data. Run against a throwaway database.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const DAY = 86400000;
const ago = (d: number) => new Date(Date.now() - d * DAY);
const ahead = (d: number) => new Date(Date.now() + d * DAY);

// scrypt hash for "testpass123"
const HASH =
  "scrypt$d426e7e49407a139e7f48cc15b408c5f$b0564f0ac17b5954e43d1b0ca8833215e0c779a0da2d2662aff5563df806c0e8741fd6f1b6e02778e8736cb00a1ffb48d6a98531ab160fb937a3c10230a06510";

const ORG = "cicforg";
const MODULES = ["programmes", "applications", "diagnostics", "valuecreation", "portfolio", "financial", "investment", "impact", "reports"];

async function main() {
  console.log("Resetting CICF demo…");
  for (const m of ["tranche", "grant", "application", "applicant", "call", "resultIndicator", "fundRisk"] as const) {
    // @ts-expect-error dynamic model access
    await prisma[m].deleteMany({ where: m === "tranche" ? {} : { orgId: ORG } }).catch(() => {});
  }
  await prisma.tranche.deleteMany({});
  await prisma.membership.deleteMany({ where: { orgId: ORG } });
  await prisma.moduleEntitlement.deleteMany({ where: { orgId: ORG } });
  await prisma.organisationSubscription.deleteMany({ where: { orgId: ORG } });
  await prisma.user.deleteMany({ where: { email: "fund@cicf.demo" } });
  await prisma.organisation.deleteMany({ where: { id: ORG } });

  await prisma.organisation.create({
    data: { id: ORG, name: "Climate Innovation Challenge Fund", type: "Challenge Fund", country: "Regional · Sub-Saharan Africa", onboardingStep: 4 },
  });
  await prisma.organisationSubscription.create({ data: { orgId: ORG, plan: "fund", status: "active" } });
  await prisma.moduleEntitlement.createMany({ data: MODULES.map((module) => ({ orgId: ORG, module, enabled: true })) });
  const user = await prisma.user.create({
    data: { name: "Amara Okeke", email: "fund@cicf.demo", role: "ADMIN", isPlatformAdmin: false, title: "Head of Portfolio", passwordHash: HASH },
  });
  await prisma.membership.create({ data: { userId: user.id, orgId: ORG, role: "ADMIN" } });

  // ---- Call for Proposals -------------------------------------------------
  const call = await prisma.call.create({
    data: {
      orgId: ORG,
      name: "Call for Proposals 2026 — Round 1",
      code: "CICF-CfP-2026-01",
      sector: "All priority sectors",
      status: "Evaluating",
      opensAt: ago(120),
      closesAt: ago(35),
      budgetEur: 6_000_000,
      targetGrants: 8,
      geography: "Sub-Saharan Africa",
      description: "Catalytic, milestone-based grants of €150k–€1m for proven, scalable climate innovations in sustainable agriculture, circular economy, water management, biodiversity, and the blue economy.",
    },
  });

  // ---- Applicants + applications -----------------------------------------
  type A = {
    name: string; country: string; sector: string; woman?: boolean; youth?: boolean; summary: string;
    eligibility: string; score?: number; stage: string; dd: string; sanctions: string; requested: number; rec?: string;
    grant?: { type: string; amount: number; status: string; contracted?: number; tranches: { amount: number; milestone: string; target: number; status: string; verified?: number; disbursed?: number }[] };
  };
  const APPS: A[] = [
    {
      name: "SolarAgro Kenya", country: "Kenya", sector: "Sustainable agriculture", woman: true,
      summary: "Solar-powered irrigation-as-a-service for smallholder farmers.",
      eligibility: "Eligible", score: 86, stage: "Approved", dd: "Cleared", sanctions: "Clear", requested: 750_000, rec: "Recommended for award",
      grant: { type: "Grant", amount: 750_000, status: "Active", contracted: 28, tranches: [
        { amount: 225_000, milestone: "Signing & inception", target: -20, status: "Disbursed", verified: -22, disbursed: -20 },
        { amount: 225_000, milestone: "1,500 farmers onboarded", target: 60, status: "Requested", verified: -2 },
        { amount: 150_000, milestone: "Working-capital facility live", target: 150, status: "Pending" },
        { amount: 150_000, milestone: "Audited results & scale plan", target: 300, status: "Pending" },
      ] },
    },
    {
      name: "ReCircle Ghana", country: "Ghana", sector: "Circular economy", youth: true,
      summary: "Franchise model turning post-consumer plastic into construction board.",
      eligibility: "Eligible", score: 81, stage: "Approved", dd: "Cleared", sanctions: "Clear", requested: 600_000, rec: "Recommended for award",
      grant: { type: "Reimbursable grant", amount: 600_000, status: "Active", contracted: 24, tranches: [
        { amount: 240_000, milestone: "Signing & plant commissioning", target: -16, status: "Disbursed", verified: -18, disbursed: -16 },
        { amount: 210_000, milestone: "3 franchise sites operating", target: 75, status: "Approved", verified: -1 },
        { amount: 150_000, milestone: "6,000 tonnes diverted", target: 210, status: "Pending" },
      ] },
    },
    {
      name: "BlueNet Senegal", country: "Senegal", sector: "Blue economy", woman: true,
      summary: "Cold-chain and traceability for small-scale sustainable fisheries.",
      eligibility: "Eligible", score: 78, stage: "Approved", dd: "Cleared", sanctions: "Clear", requested: 500_000, rec: "Recommended for award",
      grant: { type: "Grant", amount: 500_000, status: "Contracting", tranches: [
        { amount: 200_000, milestone: "Signing & inception", target: 20, status: "Pending" },
        { amount: 180_000, milestone: "4 landing sites equipped", target: 120, status: "Pending" },
        { amount: 120_000, milestone: "Co-op revenues +40%", target: 300, status: "Pending" },
      ] },
    },
    {
      name: "CoolChain Rwanda", country: "Rwanda", sector: "Sustainable agriculture", youth: true,
      summary: "Solar cold-storage hubs reducing post-harvest loss for horticulture.",
      eligibility: "Eligible", score: 83, stage: "Approved", dd: "Cleared", sanctions: "Clear", requested: 850_000, rec: "Recommended for award",
      grant: { type: "Grant", amount: 850_000, status: "Active", contracted: 40, tranches: [
        { amount: 300_000, milestone: "Signing & 2 hubs live", target: -30, status: "Disbursed", verified: -34, disbursed: -30 },
        { amount: 300_000, milestone: "8 hubs live, 5,000 farmers", target: 30, status: "Disbursed", verified: 20, disbursed: 24 },
        { amount: 150_000, milestone: "Loss reduction verified (−30%)", target: 120, status: "Requested", verified: -3 },
        { amount: 100_000, milestone: "Audited results & scale plan", target: 260, status: "Pending" },
      ] },
    },
    {
      name: "TerraRestore Tanzania", country: "Tanzania", sector: "Biodiversity conservation",
      summary: "Payments-for-restoration platform for degraded rangelands.",
      eligibility: "Eligible", score: 74, stage: "Due diligence", dd: "In progress", sanctions: "Clear", requested: 450_000, rec: "Shortlisted — DD underway",
    },
    {
      name: "HydroSense Zambia", country: "Zambia", sector: "Water management", youth: true,
      summary: "Smart metering and leak detection for peri-urban water utilities.",
      eligibility: "Eligible", score: 71, stage: "Due diligence", dd: "Flag raised", sanctions: "Clear", requested: 400_000, rec: "On hold — integrity flag under review",
    },
    {
      name: "MangroveCo Mozambique", country: "Mozambique", sector: "Blue economy", woman: true,
      summary: "Community mangrove restoration with blue-carbon revenue sharing.",
      eligibility: "Eligible", score: 69, stage: "Shortlisted", dd: "Not started", sanctions: "Pending", requested: 300_000,
    },
    {
      name: "GreenFeed Ethiopia", country: "Ethiopia", sector: "Sustainable agriculture",
      summary: "Insect-protein animal feed from organic waste streams.",
      eligibility: "Eligible", score: 66, stage: "Assessment", dd: "Not started", sanctions: "Pending", requested: 500_000,
    },
    {
      name: "EcoBrick Uganda", country: "Uganda", sector: "Circular economy",
      summary: "Low-carbon building blocks from construction and plastic waste.",
      eligibility: "Eligible", score: 58, stage: "Declined", dd: "Not started", sanctions: "Clear", requested: 350_000, rec: "Below the funding line this round",
    },
    {
      name: "AquaPure Nigeria", country: "Nigeria", sector: "Water management",
      summary: "Decentralised solar water purification kiosks.",
      eligibility: "Ineligible", stage: "Screening", dd: "Not started", sanctions: "Pending", requested: 500_000, rec: "Implementation outside eligible region",
    },
  ];

  const indicators = [
    { name: "GHG emissions avoided", level: "Outcome", sdg: "SDG 13", unit: "tCO₂e / yr", baseline: 0, target: 180_000, actual: 61_000 },
    { name: "People with improved climate resilience", level: "Outcome", sdg: "SDG 13", unit: "people", baseline: 0, target: 420_000, actual: 138_000, disaggregation: "52% women, 44% youth" },
    { name: "Smallholder farmers reached", level: "Output", sdg: "SDG 2", unit: "farmers", baseline: 0, target: 90_000, actual: 31_500, disaggregation: "48% women" },
    { name: "People with access to clean water", level: "Outcome", sdg: "SDG 6", unit: "people", baseline: 0, target: 120_000, actual: 22_000 },
    { name: "Land under sustainable management", level: "Output", sdg: "SDG 15", unit: "hectares", baseline: 0, target: 65_000, actual: 18_400 },
    { name: "Private capital mobilised", level: "Outcome", sdg: "SDG 17", unit: "€", baseline: 0, target: 9_000_000, actual: 2_350_000 },
    { name: "Women-led enterprises financed", level: "Output", sdg: "SDG 5", unit: "enterprises", baseline: 0, target: 4, actual: 3 },
    { name: "Jobs created or sustained", level: "Output", sdg: "SDG 8", unit: "jobs", baseline: 0, target: 3_200, actual: 1_050, disaggregation: "41% women, 55% youth" },
  ];
  await prisma.resultIndicator.createMany({ data: indicators.map((i) => ({ orgId: ORG, ...i })) });

  const risks = [
    { title: "HydroSense — beneficial-ownership discrepancy", category: "Integrity", severity: "High", status: "Mitigating", owner: "Integrity DD", note: "Flag raised in enhanced screening; award on hold pending clarification." },
    { title: "FX exposure on EUR-denominated tranches", category: "Financial", severity: "Medium", status: "Mitigating", owner: "Admin/Finance", note: "Disbursement timing hedged to NDF guidance." },
    { title: "CoolChain — milestone 3 slipping one quarter", category: "Delivery", severity: "Medium", status: "Open", owner: "Portfolio Manager", note: "Equipment import delays; revised plan requested." },
    { title: "BlueNet — E&S screening of landing sites", category: "E&S", severity: "Low", status: "Open", owner: "E&S / MELO", note: "Site-level environmental checklist outstanding before tranche 2." },
    { title: "Concentration in sustainable agriculture", category: "Delivery", severity: "Low", status: "Open", owner: "Head of Portfolio", note: "40% of committed capital in one sector; balance in Round 2." },
  ];
  await prisma.fundRisk.createMany({ data: risks.map((r) => ({ orgId: ORG, ...r })) });

  for (const a of APPS) {
    const applicant = await prisma.applicant.create({
      data: { orgId: ORG, name: a.name, country: a.country, sector: a.sector, womanLed: !!a.woman, youthLed: !!a.youth, summary: a.summary },
    });
    await prisma.application.create({
      data: {
        orgId: ORG, callId: call.id, applicantId: applicant.id,
        eligibility: a.eligibility, score: a.score ?? null, stage: a.stage, ddStatus: a.dd,
        sanctionsStatus: a.sanctions, requestedEur: a.requested, recommendation: a.rec ?? null, createdAt: ago(40),
      },
    });
    if (a.grant) {
      const g = await prisma.grant.create({
        data: {
          orgId: ORG, applicantId: applicant.id, reference: `CICF-G-${applicant.name.split(" ")[0].toUpperCase().slice(0, 6)}`,
          type: a.grant.type, amountEur: a.grant.amount, status: a.grant.status,
          contractedAt: a.grant.contracted ? ago(a.grant.contracted) : null,
        },
      });
      await prisma.tranche.createMany({
        data: a.grant.tranches.map((t, i) => ({
          grantId: g.id, number: i + 1, amountEur: t.amount, milestone: t.milestone,
          targetDate: t.target < 0 ? ago(-t.target) : ahead(t.target), status: t.status,
          verifiedAt: t.verified != null ? (t.verified < 0 ? ago(-t.verified) : ahead(t.verified)) : null,
          disbursedAt: t.disbursed != null ? (t.disbursed < 0 ? ago(-t.disbursed) : ahead(t.disbursed)) : null,
        })),
      });
    }
  }

  const counts = {
    applicants: await prisma.applicant.count({ where: { orgId: ORG } }),
    grants: await prisma.grant.count({ where: { orgId: ORG } }),
    tranches: await prisma.tranche.count(),
    indicators: await prisma.resultIndicator.count({ where: { orgId: ORG } }),
  };
  console.log("CICF demo seeded:", counts);
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
