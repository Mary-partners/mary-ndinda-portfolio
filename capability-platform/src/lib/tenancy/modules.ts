// Institutional modules that can be enabled per organisation (MCL Assess is always
// on and implicit). Entitlements gate both navigation and server-side access.

export const MODULES = [
  { key: "programmes", label: "Programme management" },
  { key: "applications", label: "Application management" },
  { key: "diagnostics", label: "Diagnostics" },
  { key: "valuecreation", label: "Technical assistance" },
  { key: "portfolio", label: "Portfolio monitoring" },
  { key: "financial", label: "Financial monitoring" },
  { key: "investment", label: "Investment monitoring" },
  { key: "impact", label: "Impact measurement" },
  { key: "reports", label: "Institutional reporting" },
] as const;

export type ModuleKey = (typeof MODULES)[number]["key"];

export const MODULE_KEYS = MODULES.map((m) => m.key) as ModuleKey[];

export function moduleLabel(key: string): string {
  return MODULES.find((m) => m.key === key)?.label ?? key;
}

// Enabled modules for an org, as a Set, from an entitlements array.
export function enabledModuleSet(entitlements: { module: string; enabled: boolean }[]): Set<string> {
  return new Set(entitlements.filter((e) => e.enabled).map((e) => e.module));
}
