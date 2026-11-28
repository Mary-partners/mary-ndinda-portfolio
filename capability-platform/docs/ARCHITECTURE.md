# Management Capital Lab — Integrated Architecture

## 1. Approach

A **modular monolith** on the existing Next.js 15 + Prisma + Supabase stack. One
app, one database, one auth system, clear module boundaries behind documented
service interfaces. This matches the brief (§5: "Prefer a modular monolith
initially") and avoids fragmenting the working diagnostic.

Modules are **code boundaries**, not separate deployments:

```
src/
  lib/
    assess/        # MCL Assess (existing diagnostic) — read-only interface to others
    tenancy/       # org/membership/role resolution, tenant-scoped data access
    programmes/    # programmes, cohorts, applications, selection
    portfolio/     # enterprise portfolio, financial submissions, risk
    valuecreation/ # interventions, experts, meetings, deliverables, review
    investment/    # investment records, disbursements, covenants, valuations
    insights/      # reporting engine, benchmarking
    ai/            # AI operations layer (provider-agnostic, tenant-scoped)
    automation/    # event + scheduled rules, notifications
    platformadmin/ # institutional onboarding, entitlements, subscriptions
  app/
    (app)/         # institutional workspace (tenant-scoped)
    me/            # founder workspace (preserved)
    admin/         # platform super-admin
    apply/[slug]/  # public application pages (net-new)
```

Each `lib/<module>` exposes a small typed API; cross-module calls go through those
functions, never ad-hoc Prisma queries into another module's tables. `assess/`
is **read-only** to everyone else — diagnostic outputs are retrieved via
`getFounderV2()` / a thin `assess` facade, never recomputed or mutated elsewhere.

## 2. Tenancy & request flow

Every institutional request resolves a **tenant context** before data access:

```mermaid
flowchart LR
  U[Request + cap_uid cookie] --> A[getCurrentUser]
  A --> O{org in scope?}
  O -- platform admin --> P[platform context + audit]
  O -- member --> M[resolve Membership role]
  M --> G[requireOrgAccess orgId, action]
  G --> Q[tenant-scoped data access layer]
  Q --> DB[(Postgres: rows filtered by orgId)]
  P --> DB
```

- **Source of truth for access:** `Membership(userId, orgId, role)` + `User.isPlatformAdmin`.
- **Tenant-scoped data layer:** all institutional reads/writes go through helpers that take `(ctx, …)` and inject `orgId`; no route builds a raw cross-tenant query. This is the single enforcement point the cross-tenant tests target (brief §42).
- **Assignment scoping:** experts/mentors see only assigned enterprises via an `ExpertAssignment`/sharing check layered on top of org scope.
- **Enterprise ownership vs programme data:** an `Enterprise` (today's `Company`) can exist independently; programme-submitted and institution-generated data are separate records linked by participation, governed by consent (see `DATA_MODEL.md` §ownership).

## 3. Module map (brief → implementation)

```mermaid
flowchart TB
  subgraph Public
    L[Landing / login] --> SU[Founder signup]
    AP[apply/:slug public form]
  end
  subgraph Founder
    ME[/me workspace/] --> DIAG[MCL Assess]
  end
  subgraph Institutional
    PROG[MCL Programmes] --> APPS[Applications & selection]
    APPS --> PART[Programme participation]
    PART --> DIAG
    PART --> VC[MCL Value Creation]
    VC --> EXP[Experts] & INTV[Interventions] & DEL[Deliverables + AI review]
    PORT[MCL Portfolio] --> FIN[Financial submissions] & RISK[Risk register]
    INV[Investment] --> PORT
    INS[MCL Insights: reporting] --> PROG & PORT & VC & INV & DIAG
  end
  subgraph Platform
    ADM[Super-admin: onboarding, entitlements]
  end
  AI[AI operations layer] -. assists .- APPS & DEL & FIN & PORT & INS
  AUTO[Automation + notifications] -. triggers .- APPS & VC & FIN & RISK
```

## 4. Module entitlements

An `OrganisationSubscription` / `ModuleEntitlement` record gates which modules a
tenant sees. Navigation and server guards both consult entitlements: a module
that is off is hidden **and** its routes refuse access server-side. Pricing is
**not** hard-coded — plans and limits (enterprises, programmes, users, storage,
AI usage) are configurable data (brief §37).

## 5. Security posture (summary; full detail in `SECURITY_AND_PRIVACY.md`)

- Server-side authorization on every institutional action; tenant isolation tested.
- Signed/short-lived document access via Supabase Storage; file type/size validation.
- `AuditLog` for sensitive actions (super-admin access to tenant data is justified + logged).
- AI: tenant-scoped, uploads treated as untrusted data, no autonomous material decisions, cost caps.
- Incremental auth hardening: password reset, MFA, stronger signing — without breaking the current flow.

## 6. Non-goals (this platform)

- CFO Innovation Partners back-office (sales pipeline, payroll, invoicing) — integration surface only.
- Regulated fund accounting / payment execution — investment module records and monitors; it does not move money.
- Replacing the diagnostic methodology — integrate and read only.
