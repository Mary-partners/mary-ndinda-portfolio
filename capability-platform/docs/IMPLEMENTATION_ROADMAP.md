# Implementation Roadmap

Each phase ships **functional, tested, deployable** workflows (brief §41, §43).
No phase proceeds with open security or data-integrity issues. Build order is
chosen so the existing diagnostic and founder journey keep working throughout.

Legend: ✅ exists · 🟡 extend · 🆕 new.

## Phase 0 — Audit & plan _(this deliverable)_
`PLATFORM_AUDIT.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `PERMISSIONS_MATRIX.md`,
this roadmap, `DEVELOPMENT_STATUS.md`. Backup: dev branch + Supabase PITR.
**Exit:** owner reviews and authorises Phase 1; storage + AI decisions confirmed.

## Phase 1 — Institutional foundation
- 🟡 Extend roles + `can()` matrix; 🆕 `CustomRole`.
- 🆕 Tenant-scoped data-access layer + `requireOrgAccess`; cross-tenant tests.
- 🆕 `OrganisationSubscription` / `ModuleEntitlement` / `OrganisationBranding` / `Invitation`.
- 🆕 Institutional onboarding wizard (6 steps, save/resume) + platform super-admin area (create/suspend/archive orgs, entitlements).
- 🆕 Org + programme switcher; institutional nav gated by entitlements.
- 🟡 Enterprise identity integration (reuse `Company`, no duplicates).
**Exit tests:** admin creates org; invited admin accepts + invites team; permissions hold; tenants cannot see each other.

## Phase 2 — Programmes, applications & selection _(largest net-new)_
- 🟡 Programme config (type, windows, eligibility, expanded status) + 🆕 templates + `Cohort`.
- 🆕 `ApplicationCall` + public `apply/[slug]` branded pages.
- 🆕 Form builder (`ApplicationForm`/`FormVersion`) with the §11 field types, validation, save/resume, preview.
- 🆕 `Application` intake; founders reuse authorised enterprise data with consent.
- 🆕 Screening (eligibility rules; failed-check vs missing-info distinction), `ReviewAssignment`, `EvaluationRubric`/`EvaluationScore`, `SelectionDecision`, committee workflow.
- 🆕 Application dashboard (funnel/table/analytics); 🆕 `ProgrammeParticipation` onboarding (no duplicate enterprise).
**Exit tests:** publish call → founder applies → reviewers score → committee decides → selected enterprise onboarded once.

## Phase 3 — Diagnostic integration & value creation
- 🟡 Programme-manager diagnostic requests/deadlines/status; cohort diagnostic dashboards; baseline↔reassessment compare; cohort gap segmentation — all via the **existing** `assess` read path (store version + source id; consent for reuse).
- 🆕 Support-planning engine (proposal for human approval from diagnostic + programme + financials).
- 🆕 `ExpertProfile` directory + matching; `ExpertAssignment` (assignment-level access).
- 🟡 Interventions (scope/budget/effort/outcomes/status); 🟡 meetings; deliverables + human review; 🆕 `InterventionAdoption` (delivered ≠ adopted).
**Exit tests:** request diagnostic → results in programme workspace; create intervention → expert accepts → uploads deliverable → reviewer requests revision → approve; adoption recorded separately.

## Phase 4 — Portfolio & financial monitoring
- 🆕 Portfolio workspace: configurable tables, filters, saved views, segmentation, drill-down.
- 🆕 `ReportingRequest` + `FinancialSubmission` engine (structured + documents, multi-currency, templates for low-sophistication enterprises) + workflow (requested→…→locked).
- 🆕 `FinancialMetric` intelligence (growth, margins, runway, working capital, ratios) — **missing data shown explicitly, never fabricated**.
- 🆕 `Risk` register + `EarlyWarningRule`/`RiskAlert` (verified vs alert vs hypothesis; dismiss-with-reason; escalation).
**Exit tests:** reporting request → founder submits → missing flagged → approved → metrics on dashboard; threshold breach → alert to portfolio manager.

## Phase 5 — Investment & impact
- 🆕 `Investment`/`Disbursement`/`Covenant`/`Valuation`; pipeline, DD, IC papers, approvals, monitoring; MOIC/IRR/exposure (documented methodology; not a regulated fund-accounting/payments system).
- 🆕 `IndicatorFramework`/`IndicatorObservation`: per-programme indicators, verification, baseline/midline/endline; outputs vs outcomes vs impact.
**Exit tests:** create investment → disbursement → covenant monitoring → risk alert; indicators tracked with evidence.

## Phase 6 — AI operations & reporting
- 🆕 AI layer (`AIProcessingRecord`): application briefs, deliverable review, financial extraction/checks, portfolio briefings, report drafting, founder assistant — all **assistive**, evidence-referenced, human-approved, tenant-scoped, cost-capped; uploads treated as untrusted data.
- 🆕 Institutional report engine (`ReportDefinition`/`ReportInstance`): report types (§26), traceable figures, draft→review→publish, PDF/Excel.
- 🆕 `AutomationRule` engine (events + schedules) on the existing Notification system.
**Exit tests:** deliverable AI pre-review summary; report figures trace to source; automation fires without duplicates.

## Phase 7 — Commercial readiness
- 🆕 Customer admin, module entitlements/subscription config, usage analytics, data migration, security + performance testing, deployment + monitoring, onboarding docs.
- 🆕 Fictional OceanHub-style demo tenant + investment-fund demo tenant (clearly labelled).

## Cross-cutting (every phase)
Non-destructive migrations · audit logging · empty/loading/error states · responsive · tests · `DEVELOPMENT_STATUS.md` updated · no breaking deploys to prod without authorisation.
