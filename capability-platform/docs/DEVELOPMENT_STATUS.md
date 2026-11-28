# Development Status Register

_Living record of the institutional platform build. Updated every phase._

Last updated: Phase 0 complete.

## Legend
✅ done · 🟡 in progress · ⬜ pending · ⛔ blocked

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 0 — Audit & plan | ✅ | Audit, architecture, data model, permissions, roadmap produced (`docs/`). |
| 1 — Institutional foundation | 🟡 | Authorised. Tenant authorization core landed: extended 14-role set + capability matrix (`lib/tenancy/roles.ts`), pure access decisions + server guards (`lib/tenancy/access.ts`), 8 unit tests incl. cross-tenant denial. Next: entitlement/subscription/invitation schema + onboarding wizard + super-admin area. |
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
- Tenant isolation is app-layer only (no RLS) — hardening planned Phase 1.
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
