# Permissions Matrix

Access is resolved from `Membership(userId, orgId, role)` + `User.isPlatformAdmin`,
plus assignment-level scoping for experts. Enforced **server-side** in the
tenant-scoped data layer; the UI only hides what the server already forbids.

## Roles (extends the current set: PROGRAM_MANAGER, ADVISOR, FOUNDER, REVIEWER, ADMIN)

| Role | Scope | New? |
|---|---|---|
| Platform super-admin | all tenants (justified + logged) | exists (`isPlatformAdmin`) |
| Institutional admin | one org | exists (`ADMIN`) |
| Programme director | org, multiple programmes | new |
| Programme manager | assigned programmes | exists |
| Portfolio manager | assigned portfolio | new |
| Investment manager | investments | new |
| Application reviewer | assigned applications | exists (`REVIEWER`) |
| Selection/IC member | authorised cases | new |
| TA coordinator | interventions, experts, TA budget | new |
| Mentor/coach/advisor | assigned enterprises only | exists (`ADVISOR`) |
| M&E officer | indicators, evidence, impact | new |
| Finance/grants officer | financial + disbursements | new |
| Enterprise founder | own enterprise | exists (`FOUNDER`) |
| Enterprise team member | delegated areas of own enterprise | new |
| Funder / LP | read-only authorised dashboards | new |

Custom roles supported via `CustomRole(orgId, permissions[])`.

## Capability matrix (C=create, R=read, U=update, A=approve/decide, X=none)

| Resource | Super-admin | Inst. admin | Prog. director | Prog. manager | Portfolio mgr | Investment mgr | Reviewer | IC member | TA coord | Advisor | M&E | Finance | Founder | Funder/LP |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Org settings / entitlements | A | U | R | X | X | X | X | X | X | X | X | X | X | X |
| Team & invitations | A | CU | R | X | X | X | X | X | X | X | X | X | X | X |
| Programmes | R* | CU | CUA | CU | R | X | X | X | R | X | R | X | X | R |
| Application calls / forms | R* | CU | CU | CU | X | X | X | X | X | X | X | X | — | X |
| Applications (review) | R* | R | R | RU | X | X | RU(assigned) | A | X | X | X | X | own | X |
| Selection decisions | R* | R | A | A | X | X | X | A | X | X | X | X | X | X |
| Enterprise profile | R* | R | R | RU | RU | R | R(assigned) | R | RU | R(assigned) | R | R | CRU(own) | R |
| Diagnostic results | R* | R | R | R | R | R | R(assigned) | R | R | R(assigned) | R | X | CRU(own) | R(agg) |
| Interventions | R* | R | R | CU | RU | X | X | X | CUA | RU(assigned) | R | X | R(own) | X |
| Experts & assignments | R* | R | R | CU | R | X | X | X | CUA | R(self) | X | X | X | X |
| Deliverables + review | R* | R | R | RUA | RU | X | X | X | RUA | CU(assigned) | R | X | R(own) | X |
| Financial submissions | R* | R | R | R | RUA | R | X | X | X | X | R | RUA | CRU(own) | X |
| Risks & alerts | R* | R | R | RU | CRUA | R | X | X | R | R(assigned) | R | R | R(own subset) | X |
| Investments | R* | R | R | X | R | CRUA | X | A(IC) | X | X | X | R | X | R(agg) |
| Impact indicators | R* | R | R | RU | R | X | X | X | R | R | CRUA | X | R(own) | R(agg) |
| Reports | R* | CRUA | CRUA | CRU | CRU | CRU | X | R | CRU | X | CRU | CRU | R(own) | R(published) |
| AI runs | config | R | R | R(assist) | R(assist) | R(assist) | R(assist) | X | R(assist) | R(assist) | R(assist) | R(assist) | R(founder asst) | X |

`R*` = super-admin read of tenant data is justified and audit-logged, not routine.
`own` = scoped to the user's own enterprise; `assigned` = only enterprises the user is assigned to.

## Hard rules (tested in brief §42)

- Cross-tenant read/write **always fails**, regardless of UI.
- Advisor/expert access is restricted to **assigned** enterprises only.
- Unauthorised document access fails (signed URLs + server check).
- AI never: rejects applicants, approves material financial/technical deliverables, makes investment decisions, or crosses tenant boundaries.
- Founder diagnostic results are **not** auto-disclosed to institutions without consent.
