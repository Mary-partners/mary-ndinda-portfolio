"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { requireOrgAction, AccessError } from "@/lib/tenancy/access";
import { isAssignableRole } from "@/lib/tenancy/roles";
import { MODULE_KEYS } from "@/lib/tenancy/modules";
import { setModuleEntitlement } from "@/lib/institutions";
import { inviteTeamMember } from "@/lib/team";
import { findPendingInvite, isOrgMemberEmail } from "@/lib/invitations";
import { saveProfile, createFirstProgramme, advanceOnboarding, ONBOARDING_DONE } from "@/lib/onboarding";

async function activeOrg() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.activeOrgId) redirect("/overview");
  return { user, orgId: user.activeOrgId };
}

// Onboarding is an administrator action (org_settings:update).
async function guardAdmin(orgId: string) {
  try {
    return await requireOrgAction(orgId, "org_settings", "update");
  } catch (e) {
    if (e instanceof AccessError) redirect("/overview");
    throw e;
  }
}

export async function saveProfileAction(formData: FormData) {
  const { orgId } = await activeOrg();
  await guardAdmin(orgId);
  const g = (k: string) => String(formData.get(k) ?? "");
  await saveProfile(orgId, {
    website: g("website"), countries: g("countries"), logoUrl: g("logoUrl"),
    primaryColor: g("primaryColor"), accentColor: g("accentColor"),
    defaultCurrency: g("defaultCurrency"), timezone: g("timezone"), locale: g("locale"),
  });
  await advanceOnboarding(orgId, 1);
  revalidatePath("/onboarding");
  redirect("/onboarding");
}

export async function saveModulesAction(formData: FormData) {
  const { orgId } = await activeOrg();
  await guardAdmin(orgId);
  const checked = new Set(formData.getAll("modules").map(String));
  await Promise.all(MODULE_KEYS.map((key) => setModuleEntitlement(orgId, key, checked.has(key))));
  await advanceOnboarding(orgId, 2);
  revalidatePath("/onboarding");
  redirect("/onboarding");
}

export async function onboardingInviteAction(formData: FormData) {
  const { user, orgId } = await activeOrg();
  await guardAdmin(orgId);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk || !isAssignableRole(role)) redirect("/onboarding?step=2&error=1");
  if (await isOrgMemberEmail(orgId, email)) redirect("/onboarding?step=2&error=member");
  if (await findPendingInvite(orgId, email)) redirect("/onboarding?step=2&error=pending");
  await inviteTeamMember(orgId, email, role, user.id);
  revalidatePath("/onboarding");
  redirect("/onboarding?step=2&invited=1");
}

export async function skipTeamAction() {
  const { orgId } = await activeOrg();
  await guardAdmin(orgId);
  await advanceOnboarding(orgId, 3);
  redirect("/onboarding");
}

export async function createProgrammeAction(formData: FormData) {
  const { orgId } = await activeOrg();
  await guardAdmin(orgId);
  const g = (k: string) => String(formData.get(k) ?? "");
  const name = g("name").trim();
  if (!name) redirect("/onboarding?step=3&error=1");
  await createFirstProgramme(orgId, {
    name, fundingPartner: g("fundingPartner"), objectives: g("objectives"),
    sectorCoverage: g("sectorCoverage"), geography: g("geography"),
    startDate: g("startDate"), endDate: g("endDate"),
  });
  await advanceOnboarding(orgId, ONBOARDING_DONE);
  redirect("/overview?welcome=1");
}

export async function finishOnboardingAction() {
  const { orgId } = await activeOrg();
  await guardAdmin(orgId);
  await advanceOnboarding(orgId, ONBOARDING_DONE);
  redirect("/overview?welcome=1");
}
