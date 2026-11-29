// Tenancy & RBAC core — the extended institutional role set and capability matrix.
// Authorization is decided here (pure, unit-tested). Row-level scoping ("own" /
// "assigned" enterprises) is applied by the data layer on top of these grants.
//
// Backward compatibility: the existing membership roles (ADMIN, PROGRAM_MANAGER,
// ADVISOR, REVIEWER, FOUNDER) are preserved verbatim.

export const ROLES = {
  ADMIN: "ADMIN", // institutional administrator
  PROGRAMME_DIRECTOR: "PROGRAMME_DIRECTOR",
  PROGRAM_MANAGER: "PROGRAM_MANAGER",
  PORTFOLIO_MANAGER: "PORTFOLIO_MANAGER",
  INVESTMENT_MANAGER: "INVESTMENT_MANAGER",
  REVIEWER: "REVIEWER",
  IC_MEMBER: "IC_MEMBER",
  TA_COORDINATOR: "TA_COORDINATOR",
  ADVISOR: "ADVISOR", // mentor / coach / specialist
  ME_OFFICER: "ME_OFFICER",
  FINANCE_OFFICER: "FINANCE_OFFICER",
  FOUNDER: "FOUNDER",
  ENTERPRISE_MEMBER: "ENTERPRISE_MEMBER",
  FUNDER: "FUNDER", // funder / LP, read-only
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Institutional administrator",
  PROGRAMME_DIRECTOR: "Programme director",
  PROGRAM_MANAGER: "Programme manager",
  PORTFOLIO_MANAGER: "Portfolio manager",
  INVESTMENT_MANAGER: "Investment manager",
  REVIEWER: "Application reviewer",
  IC_MEMBER: "Selection / investment committee member",
  TA_COORDINATOR: "Technical assistance coordinator",
  ADVISOR: "Mentor / coach / advisor",
  ME_OFFICER: "Monitoring & evaluation officer",
  FINANCE_OFFICER: "Finance / grants officer",
  FOUNDER: "Enterprise founder",
  ENTERPRISE_MEMBER: "Enterprise team member",
  FUNDER: "Funder / limited partner",
};

export const RESOURCES = [
  "org_settings", "team", "programmes", "applications", "selection",
  "enterprise", "diagnostic", "interventions", "experts", "deliverables",
  "financial", "risk", "investment", "impact", "reports",
] as const;
export type Resource = (typeof RESOURCES)[number];

export type Action = "read" | "create" | "update" | "approve";

// Grants per role: resource -> allowed actions. Absent = denied.
// "own"/"assigned" scoping is enforced by the data layer, not here.
const G: Record<Role, Partial<Record<Resource, Action[]>>> = {
  ADMIN: {
    org_settings: ["read", "update"], team: ["read", "create", "update"],
    programmes: ["read", "create", "update"], applications: ["read"], selection: ["read"],
    enterprise: ["read"], diagnostic: ["read"], interventions: ["read"], experts: ["read"],
    deliverables: ["read"], financial: ["read"], risk: ["read"], investment: ["read"],
    impact: ["read"], reports: ["read", "create", "update", "approve"],
  },
  PROGRAMME_DIRECTOR: {
    programmes: ["read", "create", "update", "approve"], applications: ["read"],
    selection: ["read", "approve"], enterprise: ["read"], diagnostic: ["read"],
    interventions: ["read"], experts: ["read"], deliverables: ["read"], financial: ["read"],
    risk: ["read"], investment: ["read"], impact: ["read"], reports: ["read", "create", "update", "approve"],
    team: ["read"],
  },
  PROGRAM_MANAGER: {
    programmes: ["read", "create", "update"], applications: ["read", "update"],
    selection: ["read", "approve"], enterprise: ["read", "update"], diagnostic: ["read"],
    interventions: ["read", "create", "update"], experts: ["read", "create", "update"],
    deliverables: ["read", "update", "approve"], financial: ["read"], risk: ["read", "update"],
    impact: ["read", "update"], reports: ["read", "create", "update"],
  },
  PORTFOLIO_MANAGER: {
    programmes: ["read"], enterprise: ["read", "update"], diagnostic: ["read"],
    interventions: ["read", "update"], experts: ["read"], deliverables: ["read", "update"],
    financial: ["read", "update", "approve"], risk: ["read", "create", "update", "approve"],
    investment: ["read"], impact: ["read"], reports: ["read", "create", "update"],
  },
  INVESTMENT_MANAGER: {
    enterprise: ["read"], diagnostic: ["read"], financial: ["read"], risk: ["read"],
    investment: ["read", "create", "update", "approve"], reports: ["read", "create", "update"],
  },
  REVIEWER: { applications: ["read", "update"], enterprise: ["read"], diagnostic: ["read"] },
  IC_MEMBER: {
    applications: ["read"], selection: ["read", "approve"], enterprise: ["read"],
    diagnostic: ["read"], investment: ["read", "approve"], reports: ["read"],
  },
  TA_COORDINATOR: {
    enterprise: ["read"], diagnostic: ["read"], interventions: ["read", "create", "update", "approve"],
    experts: ["read", "create", "update", "approve"], deliverables: ["read", "update", "approve"],
    risk: ["read"], reports: ["read", "create", "update"],
  },
  ADVISOR: {
    enterprise: ["read"], diagnostic: ["read"], interventions: ["read", "update"],
    experts: ["read"], deliverables: ["read", "create", "update"],
  },
  ME_OFFICER: {
    enterprise: ["read"], diagnostic: ["read"], interventions: ["read"], risk: ["read"],
    impact: ["read", "create", "update", "approve"], reports: ["read", "create", "update"],
  },
  FINANCE_OFFICER: {
    enterprise: ["read"], financial: ["read", "update", "approve"], risk: ["read"],
    investment: ["read"], reports: ["read", "create", "update"],
  },
  FOUNDER: {
    enterprise: ["read", "create", "update"], diagnostic: ["read", "create", "update"],
    interventions: ["read"], deliverables: ["read"], financial: ["read", "create", "update"],
    risk: ["read"], impact: ["read"], reports: ["read"],
  },
  ENTERPRISE_MEMBER: {
    enterprise: ["read"], financial: ["read", "create", "update"], deliverables: ["read"],
  },
  FUNDER: {
    programmes: ["read"], enterprise: ["read"], diagnostic: ["read"], investment: ["read"],
    impact: ["read"], reports: ["read"],
  },
};

export function isRole(value: string): value is Role {
  return value in ROLES;
}

// Roles that can be assigned to institutional team members (enterprise-side roles excluded).
export const ASSIGNABLE_ROLES: Role[] = (Object.values(ROLES) as Role[]).filter(
  (r) => r !== "FOUNDER" && r !== "ENTERPRISE_MEMBER"
);
export function isAssignableRole(value: string): value is Role {
  return (ASSIGNABLE_ROLES as string[]).includes(value);
}

// Does this role have `action` on `resource`? Platform-admin override is handled
// in the access layer (justified + audit-logged), not here.
export function roleCan(role: string, resource: Resource, action: Action): boolean {
  if (!isRole(role)) return false;
  return (G[role][resource] ?? []).includes(action);
}

// Any grant that lets a role see a resource at all (for nav gating).
export function roleCanSee(role: string, resource: Resource): boolean {
  if (!isRole(role)) return false;
  return (G[role][resource]?.length ?? 0) > 0;
}
