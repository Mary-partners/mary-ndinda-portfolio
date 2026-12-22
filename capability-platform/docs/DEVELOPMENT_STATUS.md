# Development Status Register

_Living record of the institutional platform build. Updated every phase._

Last updated: Phase 0 complete.

## Legend
✅ done · 🟡 in progress · ⬜ pending · ⛔ blocked

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 0 — Audit & plan | ✅ | Audit, architecture, data model, permissions, roadmap produced (`docs/`). |
| 1 — Institutional foundation | 🟡 | Authorization core (14 roles + matrix + guards, 8 tests). Additive schema live (OrganisationSubscription, ModuleEntitlement, OrganisationBranding, Invitation, CustomRole + Organisation fields). **Platform super-admin area** (`/admin/institutions`): create institution → subscription + module entitlements + ADMIN invitation; suspend/activate/archive; per-module toggles. **Invitation acceptance** (`/invite/[token]`): existing user accepts; new admin creates an account-only login (no enterprise) and accepts in one step. Nav gated for platform admins. **In-org team management** (`/team`): institutional admins invite teammates with a role (shared invitation infra), manage members, revoke invites. Self-review (code-review skill) found and fixed: team:read gate on the page + nav, invite tokens hidden from non-managers, last-admin lockout protection, duplicate-member/pending-invite guards, shared `createInvitation`/`ASSIGNABLE_ROLES` helpers. 10 tenancy tests. **Onboarding wizard** (`/onboarding`): guided first-run for a newly invited admin with save/resume via `Organisation.onboardingStep` — profile + branding, module selection, team invites, first programme; accepting an invite sets the joined org active and routes admins into the wizard; a "Finish setup" nav item appears until complete. Self-review found and fixed: accept now sets active org (wizard targeted wrong org), concurrent module writes, single-sourced done sentinel. **Entitlement-gated institutional nav**: institutional members only see nav items for modules their org has enabled; platform admins bypass gating. Self-review fixed the null-vs-empty sentinel (a non-admin with no active org now gates to nothing). **Per-route + per-action module guards**: `requireModule` guards every module-gated page (index pages and the `portfolio/[id]*` and `reports/company/[id]` detail subroutes), and `requireModuleAction` guards the mutating server actions behind gated modules (value-creation evidence/implementation/sessions, programme and enterprise creation) — so a disabled module cannot be reached by direct URL or action POST, not just hidden in nav. Self-review (high) found and fixed: detail subroutes were initially ungated, server actions enforced only role, `requireModule` duplicated the entitlement logic instead of reusing the unit-tested `moduleAvailable`, the entitlements query ran twice per request (now `cache()`-memoised), and the `?unavailable=` banner echoed arbitrary query text (now validated against `MODULE_KEYS`). 13 tenancy tests. Next: org/programme switcher, enterprise CSV import. |
| 2 — Programmes, applications, selection | ⬜ | Largest net-new build. |
| 3 — Diagnostic integration & value creation | ⬜ | Extends existing TA scaffolding. |
| 4 — Portfolio & financial monitoring | ⬜ | |
| 5 — Investment & impact | ⬜ | |
| 6 — AI operations & reporting | ⬜ | Needs AI-cost sign-off. |
| 7 — Commercial readiness | ⬜ | |

## Preserved & verified working (do not regress)
- ✅ Founder self-service signup → diagnostic → report (account-required, 90-day gate).
- ✅ MCI v2 scoring (regression tests green).
- ✅ Public landing + sign-in; platform admin overview; organisations/portfolio/reports pages.
- ✅ Session security (SESSION_SECRET set, Secure cookie, login throttle).

## Known limitations / tech debt (pre-existing)
- Module entitlements now gate nav, pages (index + detail subroutes) and the mutating server actions behind gated modules. Remaining action surfaces migrate under the same `requireModuleAction` guard as new module pages land.
- Tenant isolation is enforced in the app layer. The database itself denies all access to the Supabase `anon` and `authenticated` roles (RLS on, no policies, grants revoked); see `prisma/security/`.
- Hand-rolled auth: no password reset, no MFA — incremental in Phase 1+.
- No real document/blob storage yet — Supabase Storage planned Phase 3/4.
- No AI layer yet — Phase 6.

## Open decisions (owner)
1. Authorise phase-by-phase build starting Phase 1. ⬜
2. Confirm Supabase Storage for documents. ⬜
3. Confirm Claude API + cost caps for the AI layer (Phase 6). ⬜

## Next actions
1. Owner reviews `docs/` Phase 0 set.
2. On authorisation: begin Phase 1 (roles/matrix, tenant-scoped data layer + cross-tenant tests, entitlements, onboarding wizard, super-admin area) on the dev branch with additive migrations.

## Documentation index
- `PLATFORM_AUDIT.md` · `ARCHITECTURE.md` · `DATA_MODEL.md` · `PERMISSIONS_MATRIX.md` · `IMPLEMENTATION_ROADMAP.md` · `DEVELOPMENT_STATUS.md` (this file).
- Pending (produced as their phase starts): `PRODUCT_REQUIREMENTS.md`, `DESIGN_SYSTEM.md`, `WORKFLOW_DIAGRAMS.md`, `DIAGNOSTIC_INTEGRATION.md`, `SECURITY_AND_PRIVACY.md`, `AI_AUTOMATION_SPEC.md`, `TEST_PLAN.md`, `DEPLOYMENT_GUIDE.md`, `CUSTOMER_ONBOARDING_GUIDE.md`.
