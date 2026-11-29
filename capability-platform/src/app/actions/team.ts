"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { requireOrgAction, AccessError } from "@/lib/tenancy/access";
import { isAssignableRole } from "@/lib/tenancy/roles";
import { inviteTeamMember, revokeInvite, removeMember, adminCount } from "@/lib/team";
import { findPendingInvite, isOrgMemberEmail } from "@/lib/invitations";

async function activeOrg() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.activeOrgId) redirect("/overview");
  return { user, orgId: user.activeOrgId };
}

// Converts an authorization failure into a safe redirect rather than a 500.
async function guard(orgId: string, action: "create" | "update") {
  try {
    return await requireOrgAction(orgId, "team", action);
  } catch (e) {
    if (e instanceof AccessError) redirect("/team?error=forbidden");
    throw e;
  }
}

export async function inviteTeamMemberAction(formData: FormData) {
  const { user, orgId } = await activeOrg();
  await guard(orgId, "create");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk || !isAssignableRole(role)) redirect("/team?error=1");
  if (await isOrgMemberEmail(orgId, email)) redirect("/team?error=member");
  if (await findPendingInvite(orgId, email)) redirect("/team?error=pending");
  await inviteTeamMember(orgId, email, role, user.id);
  revalidatePath("/team");
  redirect("/team?invited=1");
}

export async function revokeInviteAction(formData: FormData) {
  const { user, orgId } = await activeOrg();
  await guard(orgId, "update");
  const inviteId = String(formData.get("inviteId") ?? "");
  if (inviteId) {
    await revokeInvite(orgId, inviteId, user.id);
    revalidatePath("/team");
  }
  redirect("/team");
}

export async function removeMemberAction(formData: FormData) {
  const { user, orgId } = await activeOrg();
  await guard(orgId, "update");
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!userId || !role) redirect("/team");
  if (userId === user.id) redirect("/team"); // never remove your own membership
  // Never leave the organisation without an administrator.
  if (role === "ADMIN" && (await adminCount(orgId)) <= 1) redirect("/team?error=lastadmin");
  await removeMember(orgId, userId, role, user.id);
  revalidatePath("/team");
  redirect("/team");
}
