"use server";

import { redirect } from "next/navigation";
import { enterViewAs, exitViewAs } from "@/lib/auth";

// Platform admin enters a read-only view of an institution's workspace.
export async function viewAsAction(formData: FormData) {
  const orgId = String(formData.get("orgId") ?? "");
  if (orgId) await enterViewAs(orgId);
  redirect("/overview");
}

export async function exitViewAsAction() {
  await exitViewAs();
  redirect("/admin/institutions");
}
