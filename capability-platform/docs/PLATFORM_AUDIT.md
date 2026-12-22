# Management Capital Lab — Phase 0 Platform Audit

_Current-state audit of the existing platform, written before any institutional
build work. Purpose: establish what exists, what is reusable, and where the real
gaps are, so new functionality is **added around** the existing diagnostic rather
than rebuilt._

## 1. Technology stack (as built)

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript (strict) | Server Components + server actions; `force-dynamic` on data pages |
| Styling | Tailwind CSS | Design tokens: navy / gold / ink / surface; `globals.css` + reusable `Page`/UI components |
| ORM / DB | Prisma 6 → Supabase PostgreSQL (`eu-west-2`) | PascalCase models; string status/role fields (documented allowed values) |
| Auth | Hand-rolled signed cookie (`cap_uid`, HMAC-SHA256) | `SESSION_SECRET` now set in prod; scrypt password hashing; 12h session; login throttling |
| PDF | pdf-lib + fontkit (Poppins embedded) | Founder snapshot + company + portfolio reports |
| Hosting | Vercel (project `cfopartners-fund-npyz`), reverse-proxied at `/platform` | Research site rewrites `/platform/*` → platform origin |
| Tests | `node:test` via tsx | MCI v2 scoring + reassessment gate |

**Reverse proxy:** platform app runs under `basePath: /platform`. `next/link` auto-prefixes; plain `<a>` and API URLs use `BASE_PATH`.

## 2. What already exists (and must be preserved)

### MCL Assess — the diagnostic (COMPLETE — do not touch methodology)
- `Framework` → `Dimension` → `Question`; `Assessment` → `Response` → `DimensionScore`.
- MCI v2 scoring engine (`scoring-v2.ts`, `mci-v2.ts`, `store-v2.ts`, `founder-v2.ts`) — equal item + 6 equal pillar weights, coverage gates, 0–100 Index, maturity bands, 90-day plan. Regression-locked by tests.
- Founder journey: `/signup` → `/me` (dashboard) → `/me/diagnostic` → `/me/results`; public token path `/assess/[token]`; PDF report.
- **Account-required + 90-day reassessment gate** already enforced (`reassess.ts`).

### Multi-tenant foundation (PARTIAL — present, needs hardening)
- `Organisation` (type: Fund/Accelerator/DFI/ESO) → `Membership` (userId, orgId, role) → tenant-scoped `Programme`, `Company`, `Framework`.
- `User.isPlatformAdmin` for the super-admin (platform-wide overview via `platform.ts`).
- App-layer isolation: `assertCompanyAccess()`, `can()` permission matrix in `auth.ts`.

### Institutional modules already scaffolded (PARTIAL)
- **Portfolio**: `portfolio.ts` stats, `/portfolio`, `/portfolio/[id]` (+ diagnostic, results), company KPIs, constraints.
- **Value creation / technical assistance**: `ImprovementPlan` (intervention) → `Milestone` + `Task`; `AdvisorySession` (meeting); `Evidence` + `EvidenceReview` (deliverable + human review).
- **Indicators**: `KpiDefinition` + `CompanyKpi` (baseline/target/actual, dataStatus incl. "unavailable").
- **Constraints/risk seed**: `ConstraintFlag` (type, severity, note).
- **Reporting**: company + portfolio PDF reports; `/reports`, `/intelligence`, `/performance`, `/scores`, `/plans`, `/evidence`, `/sessions`, `/diagnostics`.
- **Notifications** + **AuditLog** entities.
- Admin: `/organisations`, `/settings`, platform overview.

## 3. Gap analysis — existing module → brief module

| Brief module | Status | Evidence in repo | Primary gaps to build |
|---|---|---|---|
| **MCL Assess** | ✅ Complete | Framework/Assessment/v2 engine | None — integrate only |
| Institutional foundation | 🟡 Partial | Organisation/Membership/isPlatformAdmin | Onboarding wizard, module entitlements/subscription, branding, org/programme switcher, tenant-isolation hardening, extended role set |
| **MCL Programmes** | 🟡 Partial | `Programme` (basic) | Cohorts, status pipeline, templates, eligibility rules, **applications/open calls + form builder + screening + evaluation + selection** (all net-new) |
| **MCL Portfolio** | 🟡 Partial | portfolio.ts, Company, KPIs | Configurable tables/saved views, full **risk register + early-warning rules**, structured **financial submission engine** |
| **MCL Value Creation** | 🟡 Partial | ImprovementPlan/Milestone/Evidence/AdvisorySession | **Expert directory** (profiles, expertise, availability, workload, matching), intervention scope/budget/expert-days, deliverable **AI review records**, adoption-vs-delivery tracking |
| Investment management | ❌ Missing | — | `Investment`, `Disbursement`, `Covenant`, `Valuation`, pipeline, IC papers, MOIC/IRR |
| Financial monitoring | 🟡 Partial | CompanyKpi | Structured P&L/BS/CF submissions, reporting cadence/requests, submission workflow, multi-currency, financial metrics |
| Impact / M&E | 🟡 Partial | CompanyKpi | Per-programme configurable indicator frameworks, verification status, baseline/midline/endline |
| **MCL Insights** / reporting | 🟡 Partial | PDF reports | Configurable institutional report engine, report types, traceability, draft→review→publish workflow |
| AI operations layer | ❌ Missing | — | `AIProcessingRecord`, workflow-embedded assistance, evidence refs, human approval, cost controls |
| Automation / notifications | 🟡 Partial | Notification | Event + scheduled automation rule engine, channels, retry/dedupe |
| Documents / storage | 🟡 Partial | Evidence (metadata) | Real blob storage (Supabase Storage), signed access, type/size/malware validation |

**Headline:** the data-model backbone, the diagnostic, and the TA/portfolio scaffolding exist. The largest net-new builds are **Applications & selection**, **Investment management**, **structured Financial submissions**, **full Risk register + early warning**, the **AI operations layer**, and **institutional onboarding/entitlements** — plus **systematic tenant-isolation hardening**.

## 4. Reusable components (build on these, don't duplicate)

- **Auth & sessions** (`auth.ts`): `getCurrentUser`, `requireUser`, `assertCompanyAccess`, `can()` — extend the role set + matrix; do not replace.
- **Tenant model**: `Organisation`/`Membership`/`orgId` scoping — extend with programme/enterprise/assignment-level scopes.
- **Design system**: `components/ui/Page` (`PageHeader`, `StatCard`, `Panel`), charts, navy/gold tokens, motion utilities, `FounderShell`, `AuthShell`.
- **Diagnostic read path**: `getFounderV2()`, `store-v2.ts` — the sanctioned way to retrieve diagnostic outputs.
- **PDF engine** (`pdf-report.ts`): the `Doc` class, Poppins, link annotations — reuse for institutional reports.
- **Notifications + AuditLog**: extend rather than recreate.
- **Nav/constants** (`nav.ts`, `constants.ts`): DIMENSION_META, READINESS_BANDS, role labels.

## 5. Technical risks & mitigations

| Risk | Severity | Mitigation |
|---|---|---|
| Tenant isolation is app-layer only | High | Centralise every query behind tenant-scoped data-access helpers; add a `requireOrgAccess(orgId, action)` guard used by all institutional routes; add cross-tenant access tests (brief §42). Direct Supabase API access is closed (RLS on, grants revoked; see `prisma/security/`). Per-tenant RLS policies remain an option as defense-in-depth. |
| Hand-rolled auth (truncated HMAC, no MFA/reset) | Medium | Add password reset + MFA + stronger signing incrementally; keep the current scheme working meanwhile. |
| Schema growth / migration safety | Medium | Additive, reversible Prisma migrations only; Supabase PITR as backup; never drop/rename existing columns in place. |
| Document storage absent | Medium | Adopt Supabase Storage with signed URLs before any deliverable/financial upload feature ships. |
| AI cost & data leakage | Medium | Per-org AI entitlements + cost caps; treat uploads as untrusted data; scope every AI call to one tenant; log all AI runs (`AIProcessingRecord`). |
| Scope (full SaaS in one pass) | High | Strict phase gates (§ roadmap); each phase ships functional, tested workflows; no phase proceeds with open security/data-integrity issues. |

## 6. Decisions requiring the owner's confirmation

1. **Sequencing** — build phase-by-phase (Phase 1 institutional foundation first), each phase a reviewable, deployable increment. (Recommended; do not attempt the whole suite at once.)
2. **Document storage** — use **Supabase Storage** (same project) with signed URLs. (No new vendor, no extra cost beyond storage.)
3. **AI layer** — use the **Claude API** for the AI operations layer in Phase 6; incurs metered API cost; gated per-org with cost caps. Confirm cost is acceptable before Phase 6.
4. **Demo workspace** — build a clearly-labelled fictional OceanHub-style demo tenant (brief §38), never real third-party data.

See `IMPLEMENTATION_ROADMAP.md` for the phased plan and `DATA_MODEL.md` for the additive schema.
