"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser, login, setActiveOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createInstitution, setSubscriptionStatus, setModuleEntitlement, acceptInvitation, getInvitationByToken } from "@/lib/institutions";

async function requirePlatformAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.isPlatformAdmin) redirect("/overview");
  return user;
}

export async function createInstitutionAction(formData: FormData) {
  const user = await requirePlatformAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const adminEmail = String(formData.get("adminEmail") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim();
  const plan = String(formData.get("plan") ?? "pilot");
  const modules = formData.getAll("modules").map(String);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail);
  if (!name || !type || !emailOk) redirect("/admin/institutions?error=1");
  await createInstitution({ name, type, country: country || null, adminEmail, modules, plan }, user.id);
  revalidatePath("/admin/institutions");
  redirect("/admin/institutions?created=1");
}

export async function setSubscriptionStatusAction(formData: FormData) {
  const user = await requirePlatformAdmin();
  const orgId = String(formData.get("orgId") ?? "");
  const status = String(formData.get("status") ?? "") as "active" | "suspended" | "archived";
  if (orgId && ["active", "suspended", "archived"].includes(status)) {
    await setSubscriptionStatus(orgId, status, user.id);
    revalidatePath("/admin/institutions");
  }
  redirect("/admin/institutions");
}

export async function toggleModuleAction(formData: FormData) {
  await requirePlatformAdmin();
  const orgId = String(formData.get("orgId") ?? "");
  const moduleKey = String(formData.get("module") ?? "");
  const enabled = String(formData.get("enabled") ?? "") === "true";
  if (orgId && moduleKey) {
    await setModuleEntitlement(orgId, moduleKey, enabled);
    revalidatePath("/admin/institutions");
  }
  redirect("/admin/institutions");
}

export async function acceptInvitationAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const user = await getCurrentUser();
  if (!user) redirect(`/invite/${token}`);
  const result = await acceptInvitation(token, user);
  if (!result.ok) redirect(`/invite/${token}?error=${result.reason}`);
  await setActiveOrg(result.orgId); // target the org just joined, not a prior active org
  // Admins land in the onboarding wizard (which self-routes to /overview if done);
  // other roles fall through to /overview since they lack onboarding access.
  redirect("/onboarding");
}

// New institutional admin with no account yet: create an account-only login (no
// enterprise) using the invited email, then accept the membership in one step.
export async function acceptInvitationSignup(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const invite = await getInvitationByToken(token);
  if (!invite || invite.status !== "pending" || invite.expiresAt < new Date()) redirect(`/invite/${token}?error=invalid`);
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const email = invite.email.toLowerCase();
  if (!name || password.length < 8) redirect(`/invite/${token}?error=form`);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect(`/invite/${token}?error=exists`);
  const user = await prisma.user.create({ data: { name, email, role: "ADMIN", title: "Administrator", passwordHash: hashPassword(password) } });
  await login(user.id);
  const result = await acceptInvitation(token, user);
  if (!result.ok) redirect(`/invite/${token}?error=${result.reason}`);
  await setActiveOrg(result.orgId);
  redirect("/onboarding");
}
