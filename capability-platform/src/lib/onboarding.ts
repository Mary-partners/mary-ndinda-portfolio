import { prisma } from "./prisma";

// Institutional onboarding wizard state. `Organisation.onboardingStep` holds the
// number of completed steps (0..N); ONBOARDING_DONE marks a finished workspace.

export const ONBOARDING_STEPS = [
  { key: "profile", title: "Organisation profile", desc: "Your brand, countries and defaults." },
  { key: "modules", title: "Workspace modules", desc: "Choose what your team will use." },
  { key: "team", title: "Invite your team", desc: "Add colleagues now or later." },
  { key: "programme", title: "Your first programme", desc: "Create a programme or portfolio." },
] as const;

// A workspace is "done" once every step is complete. Single-sourced from the
// step list so adding/reordering steps can't desync the done check.
export const ONBOARDING_DONE = ONBOARDING_STEPS.length;
export const LAST_STEP = ONBOARDING_STEPS.length - 1;

export function isOnboardingDone(step: number) {
  return step >= ONBOARDING_STEPS.length;
}

export async function getOnboarding(orgId: string) {
  return prisma.organisation.findUnique({
    where: { id: orgId },
    include: { branding: true, entitlements: true, _count: { select: { programmes: true, memberships: true, invitations: true } } },
  });
}

export interface ProfileInput {
  website?: string; countries?: string; logoUrl?: string;
  primaryColor?: string; accentColor?: string; defaultCurrency?: string; timezone?: string; locale?: string;
}

export async function saveProfile(orgId: string, d: ProfileInput) {
  await prisma.organisation.update({ where: { id: orgId }, data: { website: d.website?.trim() || null, countries: d.countries?.trim() || null } });
  const branding = {
    logoUrl: d.logoUrl?.trim() || null,
    primaryColor: d.primaryColor?.trim() || null,
    accentColor: d.accentColor?.trim() || null,
    defaultCurrency: d.defaultCurrency?.trim() || null,
    timezone: d.timezone?.trim() || null,
    locale: d.locale?.trim() || null,
  };
  await prisma.organisationBranding.upsert({ where: { orgId }, create: { orgId, ...branding }, update: branding });
}

export interface ProgrammeInput {
  name: string; fundingPartner?: string; objectives?: string; sectorCoverage?: string;
  geography?: string; startDate?: string; endDate?: string;
}

export async function createFirstProgramme(orgId: string, d: ProgrammeInput) {
  return prisma.programme.create({
    data: {
      orgId,
      name: d.name.trim(),
      fundingPartner: d.fundingPartner?.trim() || null,
      objectives: d.objectives?.trim() || null,
      sectorCoverage: d.sectorCoverage?.trim() || null,
      geography: d.geography?.trim() || null,
      startDate: d.startDate ? new Date(d.startDate) : null,
      endDate: d.endDate ? new Date(d.endDate) : null,
      status: "Planned",
    },
  });
}

// Advance onboarding to at least `step` (never moves it backwards).
export async function advanceOnboarding(orgId: string, step: number) {
  const org = await prisma.organisation.findUnique({ where: { id: orgId }, select: { onboardingStep: true } });
  const next = org && org.onboardingStep > step ? org.onboardingStep : step;
  await prisma.organisation.update({ where: { id: orgId }, data: { onboardingStep: next } });
}
