"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, assertCompanyAccess, can } from "@/lib/auth";
import { requireModuleAction } from "@/lib/tenancy/access";
import { DOC_STATUSES } from "@/lib/dataroom";

const s = (v: FormDataEntryValue | null) => String(v ?? "").trim();

export async function addRequirement(formData: FormData) {
  const user = await requireUser();
  await requireModuleAction("portfolio");
  if (!can(user, "company.manage")) throw new Error("FORBIDDEN");
  const name = s(formData.get("name"));
  if (!name) return;
  await prisma.dataRoomRequirement.create({
    data: {
      orgId: user.activeOrgId,
      name,
      category: s(formData.get("category")) || "General",
      description: s(formData.get("description")) || null,
      required: s(formData.get("required")) !== "false",
      sortOrder: Number(s(formData.get("sortOrder"))) || 0,
    },
  });
  await prisma.auditLog.create({ data: { userId: user.id, orgId: user.activeOrgId, entity: "DataRoomRequirement", action: "create", detail: name } });
  revalidatePath("/dataroom");
}

// Records a document against a company. File bytes are stored by the storage
// layer (phase 2); storageKey holds the private reference once configured.
export async function uploadDocument(formData: FormData) {
  const user = await requireUser();
  await requireModuleAction("portfolio");
  if (!can(user, "company.manage")) throw new Error("FORBIDDEN");
  const companyId = s(formData.get("companyId"));
  await assertCompanyAccess(companyId, user);
  const file = formData.get("file");
  const fileName = file instanceof File && file.name ? file.name : s(formData.get("fileName")) || "document";
  const fileSize = file instanceof File ? file.size : 0;
  const contentType = file instanceof File ? file.type : null;

  const storageKey = await storeFile(user.activeOrgId, companyId, file);

  await prisma.dataRoomDocument.create({
    data: {
      orgId: user.activeOrgId,
      companyId,
      requirementId: s(formData.get("requirementId")) || null,
      name: s(formData.get("name")) || fileName,
      category: s(formData.get("category")) || "General",
      status: "Submitted",
      fileName, fileSize, contentType, storageKey,
      uploadedById: user.id,
    },
  });
  await prisma.auditLog.create({ data: { userId: user.id, orgId: user.activeOrgId, entity: "DataRoomDocument", entityId: companyId, action: "upload", detail: fileName } });
  revalidatePath(`/portfolio/${companyId}/dataroom`);
}

export async function setDocumentStatus(documentId: string, status: string, companyId: string) {
  const user = await requireUser();
  await requireModuleAction("portfolio");
  if (!can(user, "company.manage")) throw new Error("FORBIDDEN");
  await assertCompanyAccess(companyId, user);
  if (!DOC_STATUSES.includes(status as never)) throw new Error("BAD_STATUS");
  const doc = await prisma.dataRoomDocument.findUnique({ where: { id: documentId }, select: { orgId: true } });
  if (!doc || doc.orgId !== user.activeOrgId) throw new Error("NOT_FOUND");
  await prisma.dataRoomDocument.update({ where: { id: documentId }, data: { status } });
  revalidatePath(`/portfolio/${companyId}/dataroom`);
}

// --- Storage layer (phase 2) -------------------------------------------------
// Returns a private reference to the stored bytes, or null when storage is not
// yet configured (the data room still tracks the document metadata). Wire a
// private provider here (Supabase Storage / Vercel Blob) with signed view URLs.
async function storeFile(_orgId: string, _companyId: string, _file: FormDataEntryValue | null): Promise<string | null> {
  return null;
}
