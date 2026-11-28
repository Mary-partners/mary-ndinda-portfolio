# Data Model — Existing + Additive Plan

## 1. Principles

- **Additive only.** New tables and nullable columns; never drop/rename existing
  columns in a release. Reversible Prisma migrations; Supabase PITR as backup.
- **Reuse before create.** Extend `Company`, `Programme`, `Membership`, `Evidence`,
  `AdvisorySession`, `CompanyKpi` rather than duplicating them.
- **Stable enterprise identity.** `Company` is the enterprise record (we keep the
  table name for compatibility; "Enterprise" is the product term). One enterprise,
  many programme participations.
- **Provenance everywhere.** ownerUserId / createdById / orgId / timestamps / version.

## 2. Existing entities (source of truth)

| Entity | Owns | Source of truth for |
|---|---|---|
| `User`, `Membership` | identity, org roles | who can do what, where |
| `Organisation` | tenant | institutional workspace |
| `Programme` | programme config | a programme |
| `Company` | enterprise | the enterprise record |
| `FounderProfile` | qualitative founder data | founder context |
| `Framework/Dimension/Question` | instrument | diagnostic definition (immutable per version) |
| `Assessment/Response/DimensionScore` | diagnostic results | **diagnostic outputs (read-only to other modules)** |
| `ImprovementPlan/Milestone/Task` | interventions | technical-assistance plan |
| `Evidence/EvidenceReview` | deliverables + review | deliverable lifecycle |
| `AdvisorySession` | meetings | coaching/mentoring records |
| `ConstraintFlag` | constraints | risk seed |
| `KpiDefinition/CompanyKpi` | indicators | KPI/financial/impact observations |
| `Notification`, `AuditLog` | comms, audit | notifications, audit trail |

## 3. Additive entities (by phase)

### Phase 1 — Institutional foundation
- `OrganisationSubscription { orgId, plan, status(pilot/active/suspended), startsAt, endsAt }`
- `ModuleEntitlement { orgId, module, enabled, limits(json) }`
- `OrganisationBranding { orgId, logoUrl, primaryColor, accentColor, defaultCurrency, timezone, locale }`
- `Invitation { orgId, email, role, token, expiresAt, acceptedAt, invitedById }`
- Extend `Organisation`: `website, countries, primaryContactUserId, onboardingStep`.
- Extend `Membership.role` allowed values to the full role set (see `PERMISSIONS_MATRIX.md`); add optional `CustomRole { orgId, name, permissions(json) }`.

### Phase 2 — Programmes, applications, selection
- Extend `Programme`: `type, applicationOpensAt, applicationClosesAt, eligibility(json), status` (expanded pipeline), `templateOfId`.
- `Cohort { programmeId, name, startDate, endDate, status }`; `Company.cohortId?`.
- `ApplicationCall { programmeId, slug(unique), title, descriptionMd, benefitsMd, deadline, privacyNoticeMd, status, branding }`.
- `ApplicationForm { callId, version, schema(json) }` (form builder: field types per brief §11), `FormVersion` snapshotting.
- `Application { callId, enterpriseId?, applicantUserId, data(json), status(pipeline), submittedAt }` + `ApplicationDocument`.
- `ReviewAssignment { applicationId, reviewerId, dueDate, conflictDeclared }`.
- `EvaluationRubric { callId, version, criteria(json, weights) }`; `EvaluationScore { assignmentId, rubricVersion, scores(json), comment }`.
- `SelectionDecision { applicationId, stage, decision, decidedById, rationale, decidedAt }`.
- `ProgrammeParticipation { enterpriseId, programmeId, cohortId?, status, acceptedAt, agreementAccepted }` (converts a won application; no duplicate enterprise).

### Phase 3 — Value creation (extends existing)
- `ExpertProfile { userId, orgId?, bio, expertise[], sectors[], countries[], languages[], qualifications, availability, external(bool) }`.
- `ExpertAssignment { expertId, enterpriseId, interventionId?, scope, status, startDate, endDate }` (assignment-level access scope).
- Extend `ImprovementPlan` → intervention fields: `programmeId, constraintRef, objective, scopeOfWork, estimatedEffort, approvedBudget, reviewCriteria, expectedOutcome, status(expanded), approvalStatus`.
- `InterventionAdoption { interventionId, deliverableMet(bool), adoptionStatus, outcomeNote }` — separates "delivered" from "adopted" (brief §17).
- Extend `Evidence` → deliverable fields: `interventionId, milestoneId, requiredDeliverableId, version`; add `DeliverableReviewAI` (see Phase 6).

### Phase 4 — Portfolio, financial, risk
- `ReportingRequest { orgId, enterpriseId, period, cadence, dueDate, requirements(json), status }`.
- `FinancialSubmission { requestId, enterpriseId, period, currency, reportingCurrency, fxRate, fxDate, status(pipeline), version, data(json: P&L/BS/CF), documents }`.
- `FinancialMetric { submissionId, key, value, status(actual/estimated/unavailable) }` — never fabricate; missing shown explicitly.
- `Risk { enterpriseId, orgId, category, description, evidence, likelihood, impact, severity, ownerId, mitigation, targetDate, status, source(verified/alert/hypothesis) }`.
- `EarlyWarningRule { orgId, name, condition(json), severity, enabled }`; `RiskAlert { ruleId, enterpriseId, firedAt, status(open/dismissed/escalated), dismissedReason }`.

### Phase 5 — Investment & impact
- `Investment { orgId, fundId?, enterpriseId, instrument(equity/debt/grant/blended), commitment, currency, disbursed, terms, ownershipPct?, interestRate?, maturityDate?, valuation?, managerId }`.
- `Disbursement { investmentId, amount, date, conditionMet }`; `Covenant { investmentId, description, dueDate, status }`; `Valuation { investmentId, date, value, method }`.
- `IndicatorFramework { orgId/programmeId, indicators(json: baseline/target/definition/source/verification) }`; `IndicatorObservation { frameworkId, enterpriseId, indicatorKey, period, value, evidence, verified }`.

### Phase 6 — AI & reporting
- `AIProcessingRecord { orgId, module, subjectType, subjectId, prompt, model, inputRefs(json), output(json), confidence, costTokens, createdById, status }` — every AI run logged, tenant-scoped.
- `ReportDefinition { orgId, type, config(json: sections/branding/period) }`; `ReportInstance { definitionId, scope, status(draft/review/published), figuresTrace(json), pdfUrl, version }`.
- `AutomationRule { orgId, trigger(event/schedule), condition(json), actions(json), enabled }`.
- `Document { orgId, enterpriseId?, storageKey, type, size, uploadedById, access(json) }` (Supabase Storage key; signed access).

## 4. Enterprise data ownership & sharing (brief §33)

Five visibility classes, enforced by the data-access layer:
1. Enterprise-owned (profile, self-run diagnostic) — founder controls.
2. Programme-submitted (application, submissions to a programme) — visible to that org/programme.
3. Institution-generated (reviews, risk, investment) — visible to that org only.
4. Confidential advisor/investment records — role-gated within the org.
5. Explicitly shared (consent-based) — e.g., a founder authorises reuse of diagnostic results into an application or a second programme.

`ConsentGrant { enterpriseId, grantedToOrgId, scope, grantedAt, revokedAt }` records consent; `AccessLog` (via `AuditLog`) records reads of sensitive records. Participation in one programme never auto-exposes data to another org. Research use is governed separately and never follows automatically from participation.

## 5. Migration strategy

- One Prisma migration per additive group; each reviewed and reversible.
- Backfill with data migrations (idempotent), never destructive SQL on live tables.
- Keep `Company.inviteToken`, `ownerUserId`, scenarioTag, isDemo semantics intact.
- Produce the ERD (`DATA_MODEL` diagram) and keep this file as the data dictionary.
