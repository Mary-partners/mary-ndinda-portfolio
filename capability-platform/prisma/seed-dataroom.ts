// Demo data-room data on top of the main seed (Azure Impact Fund + companies).
// Fictional. Local/throwaway DB only.
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const DAY = 86400000;
const ago = (d: number) => new Date(Date.now() - d * DAY);
const HASH = "scrypt$d426e7e49407a139e7f48cc15b408c5f$b0564f0ac17b5954e43d1b0ca8833215e0c779a0da2d2662aff5563df806c0e8741fd6f1b6e02778e8736cb00a1ffb48d6a98531ab160fb937a3c10230a06510";
const MODULES = ["programmes", "applications", "diagnostics", "valuecreation", "portfolio", "financial", "investment", "impact", "reports"];

async function main() {
  const org = await prisma.organisation.findFirst({ where: { name: { contains: "Azure" } } });
  if (!org) throw new Error("run the main seed first");
  await prisma.organisation.update({ where: { id: org.id }, data: { name: "Ocean Hub Africa", type: "Accelerator", onboardingStep: 4 } });
  await prisma.organisationSubscription.upsert({ where: { orgId: org.id }, create: { orgId: org.id, plan: "pilot", status: "active" }, update: { status: "active" } });
  for (const m of MODULES) await prisma.moduleEntitlement.upsert({ where: { orgId_module: { orgId: org.id, module: m } }, create: { orgId: org.id, module: m, enabled: true }, update: { enabled: true } });
  await prisma.user.updateMany({ where: { email: "pm@demo.mcl" }, data: { passwordHash: HASH } });
  await prisma.membership.updateMany({ where: { userId: (await prisma.user.findUnique({ where: { email: "pm@demo.mcl" } }))!.id, orgId: org.id }, data: { role: "ADMIN" } });

  await prisma.dataRoomDocument.deleteMany({ where: { orgId: org.id } });
  await prisma.dataRoomRequirement.deleteMany({ where: { orgId: org.id } });

  const reqs = [
    { name: "Certificate of incorporation", category: "Legal", required: true },
    { name: "Audited financial statements (FY2025)", category: "Financial", required: true },
    { name: "Management accounts (latest quarter)", category: "Financial", required: true },
    { name: "Shareholding / cap table", category: "Legal", required: true },
    { name: "Business plan / strategy", category: "Commercial", required: true },
    { name: "Board charter & governance policies", category: "Governance", required: true },
    { name: "Tax compliance certificate", category: "Legal", required: true },
    { name: "Impact / ESG policy", category: "Impact", required: false },
  ];
  const created: Record<string, string> = {};
  for (let i = 0; i < reqs.length; i++) {
    const r = await prisma.dataRoomRequirement.create({ data: { orgId: org.id, sortOrder: i, ...reqs[i] } });
    created[reqs[i].name] = r.id;
  }

  const company = await prisma.company.findFirst({ where: { orgId: org.id, OR: [{ tradingName: "ColdLink" }, { legalName: { contains: "ColdLink" } }] } })
    ?? await prisma.company.findFirst({ where: { orgId: org.id } });
  if (!company) throw new Error("no company found");

  const docs = [
    { req: "Certificate of incorporation", name: "Certificate of incorporation.pdf", cat: "Legal", status: "Accepted", size: 420_000, days: 40 },
    { req: "Audited financial statements (FY2025)", name: "ColdLink audited financials FY2025.pdf", cat: "Financial", status: "Under review", size: 2_300_000, days: 9 },
    { req: "Management accounts (latest quarter)", name: "Q3 2026 management accounts.xlsx", cat: "Financial", status: "Submitted", size: 180_000, days: 3 },
    { req: "Shareholding / cap table", name: "Cap table 2026.xlsx", cat: "Legal", status: "Accepted", size: 64_000, days: 38 },
    { req: "Business plan / strategy", name: "Business plan v3.pdf", cat: "Commercial", status: "Needs update", size: 5_100_000, days: 20 },
  ];
  for (const d of docs) {
    await prisma.dataRoomDocument.create({
      data: { orgId: org.id, companyId: company.id, requirementId: created[d.req] ?? null, name: d.name, category: d.cat, status: d.status, fileName: d.name, fileSize: d.size, createdAt: ago(d.days) },
    });
  }

  console.log("Data room seeded:", { org: "Ocean Hub Africa", company: company.tradingName || company.legalName, companyId: company.id, requirements: reqs.length, documents: docs.length });
}
main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
