"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createSupportRequest, setSupportStatus, SUPPORT_STATUSES, type SupportStatus } from "@/lib/support";

async function audit(userId: string, orgId: string, entity: string, entityId: string, action: string, detail?: string) {
  await prisma.auditLog.create({ data: { userId, orgId, entity, entityId, action, detail } });
}

export async function submitSupportRequest(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.activeOrgId) redirect("/overview");

  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!subject || !message) redirect("/support?error=1");

  await createSupportRequest({
    orgId: user.activeOrgId,
    userId: user.id,
    name: user.name,
    email: user.email,
    subject: subject.slice(0, 200),
    message: message.slice(0, 4000),
  });
  await audit(user.id, user.activeOrgId, "SupportRequest", user.activeOrgId, "create", subject.slice(0, 120));
  revalidatePath("/support");
  redirect("/support?sent=1");
}

// Platform administrators only: move a request through Open / Answered / Closed.
export async function updateSupportStatus(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.isPlatformAdmin) redirect("/support");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (id && (SUPPORT_STATUSES as readonly string[]).includes(status)) {
    await setSupportStatus(id, status as SupportStatus);
    revalidatePath("/support");
  }
  redirect("/support");
}
