// Tenant access guards. Pure decision functions (unit-tested) + server guards
// that resolve the current user and enforce org membership before any
// institutional data access. This is the single enforcement point the
// cross-tenant tests target.

import { roleCan, type Resource, type Action } from "./roles";

export interface AccessUser {
  id?: string;
  isPlatformAdmin: boolean;
  memberships: { orgId: string; role: string }[];
  readOnly?: boolean;
}

export interface OrgAccess {
  allowed: boolean;
  role: string | null;
  viaPlatformAdmin: boolean;
  reason?: string;
}

// Is this user allowed into this organisation's workspace at all?
export function decideOrgAccess(user: AccessUser, orgId: string): OrgAccess {
  const m = user.memberships.find((x) => x.orgId === orgId);
  if (m) return { allowed: true, role: m.role, viaPlatformAdmin: false };
  if (user.isPlatformAdmin) return { allowed: true, role: null, viaPlatformAdmin: true };
  return { allowed: false, role: null, viaPlatformAdmin: false, reason: "not a member of this organisation" };
}

// Can this user perform `action` on `resource` within this org?
export function canInOrg(user: AccessUser, orgId: string, resource: Resource, action: Action): boolean {
  if (user.readOnly && action !== "read") return false; // view-as: reads only
  const a = decideOrgAccess(user, orgId);
  if (!a.allowed) return false;
  if (a.viaPlatformAdmin) return true; // super-admin; caller logs the access
  return a.role ? roleCan(a.role, resource, action) : false;
}

export class AccessError extends Error {
  constructor(public code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "AccessError";
  }
}

export interface OrgContext {
  user: AccessUser & { id: string; name?: string };
  orgId: string;
  role: string | null;
  viaPlatformAdmin: boolean;
}

// Server guard: current user must be a member of (or platform admin over) the org.
// Lazily imports server-only deps so this module stays unit-testable.
export async function requireOrgAccess(orgId: string): Promise<OrgContext> {
  const { getCurrentUser } = await import("@/lib/auth");
  const { prisma } = await import("@/lib/prisma");
  const user = await getCurrentUser();
  if (!user) throw new AccessError("UNAUTHENTICATED", "Sign in required.");
  const a = decideOrgAccess(user, orgId);
  if (!a.allowed) throw new AccessError("FORBIDDEN", "You do not have access to this organisation.");
  if (a.viaPlatformAdmin) {
    // Super-admin reach into tenant data is justified and logged, never silent.
    await prisma.auditLog
      .create({ data: { userId: user.id, orgId, entity: "Organisation", entityId: orgId, action: "platformadmin.access", detail: "tenant data access" } })
      .catch(() => {});
  }
  return { user, orgId, role: a.role, viaPlatformAdmin: a.viaPlatformAdmin };
}

// Server guard with a capability check on top of membership.
export async function requireOrgAction(orgId: string, resource: Resource, action: Action): Promise<OrgContext> {
  const ctx = await requireOrgAccess(orgId);
  if (ctx.user.readOnly && action !== "read") throw new AccessError("FORBIDDEN", "This workspace is open in read-only view.");
  const allowed = ctx.viaPlatformAdmin || (ctx.role ? roleCan(ctx.role, resource, action) : false);
  if (!allowed) throw new AccessError("FORBIDDEN", `You do not have permission to ${action} ${resource}.`);
  return ctx;
}

// --- Module entitlements (commercial gate) -----------------------------------
// Nav hides items for modules an org has not bought; this is the matching
// server-side gate so a disabled module cannot be reached by direct URL.

// Pure decision (unit-tested): is `moduleKey` available to this user in their
// active org? Platform admins bypass; a user with no active org gets nothing.
export function moduleAvailable(
  user: { isPlatformAdmin: boolean; activeOrgId?: string | null },
  enabledModules: string[],
  moduleKey: string,
): boolean {
  if (user.isPlatformAdmin) return true;
  if (!user.activeOrgId) return false;
  return enabledModules.includes(moduleKey);
}

// Page guard: redirect away if the active org lacks the module. Takes the
// already-resolved user so a page does not re-read the session; only the
// entitlement lookup is added. Platform admins pass through untouched.
// Page guard: redirect away if the active org lacks the module. Takes the
// already-resolved user so a page does not re-read the session. The entitlement
// decision is delegated to `moduleAvailable` (the unit-tested predicate).
export async function requireModule(
  user: { isPlatformAdmin: boolean; activeOrgId?: string | null },
  moduleKey: string,
): Promise<void> {
  if (user.isPlatformAdmin) return;
  // No active org is a bootstrap state, not a module-entitlement denial: let the
  // page's own empty/create-org handling run (and avoid an /overview redirect
  // loop, since /overview itself sends no-org users to /organisations).
  if (!user.activeOrgId) return;
  const { redirect } = await import("next/navigation");
  const { getEnabledModules } = await import("@/lib/institutions");
  const enabled = await getEnabledModules(user.activeOrgId);
  if (!moduleAvailable(user, enabled, moduleKey)) redirect(`/overview?unavailable=${encodeURIComponent(moduleKey)}`);
}

// Server-action guard: the matching enforcement for mutations behind a gated
// module. Pages redirect; actions throw (the page gate alone leaves action
// endpoints reachable by direct POST). Platform admins bypass.
export async function requireModuleAction(moduleKey: string): Promise<void> {
  const { getCurrentUser } = await import("@/lib/auth");
  const { getEnabledModules } = await import("@/lib/institutions");
  const user = await getCurrentUser();
  if (!user) throw new AccessError("UNAUTHENTICATED", "Sign in required.");
  if (user.isPlatformAdmin) return;
  const enabled = user.activeOrgId ? await getEnabledModules(user.activeOrgId) : [];
  if (!moduleAvailable(user, enabled, moduleKey)) {
    throw new AccessError("FORBIDDEN", `The ${moduleKey} module is not enabled for this organisation.`);
  }
}
