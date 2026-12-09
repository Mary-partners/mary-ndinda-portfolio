# Data Room — scope

A per-company data room so a portfolio manager (e.g. Ocean Hub) keeps every company's
documents, templates and verification in one place, instead of scattered Google Drives
and Notion. Replaces "where is their latest financial statement?" with a structured,
tracked checklist and a completeness view.

## Who uses it
- **Portfolio team (Ocean Hub)** — defines what each company must provide, reviews uploads,
  tracks completeness, makes decisions.
- **Experts/advisors** — upload and update documents while working with a company; progress
  rolls up to the portfolio, not kept "in pieces".
- **Companies (later)** — upload their own documents through their invite, against a checklist.

## Core concepts
- **Requirement (template item):** something a company must provide, e.g. "Audited financials
  FY2025", "Business registration", "Management accounts (latest quarter)". Grouped by category
  (Financial, Legal, Governance, Commercial, Impact). Defined once per workspace, applied to
  every company.
- **Document:** an uploaded file linked (optionally) to a requirement, with a review status
  (Submitted → Under review → Accepted / Needs update).
- **Completeness:** required items provided ÷ required items, per company and across the portfolio.

## Phases
1. **Structure & tracking (this increment).** Data model, per-company data room page: the
   requirements checklist with provided/missing status, the document list, completeness, and a
   simple rules-based "readiness" check (what required items are still missing). Review workflow.
2. **Private file storage & upload.** Store the actual files privately (Supabase Storage or
   Vercel Blob, private access only, signed short-lived view links). Upload from the portfolio
   team now; from companies via their invite later. Needs a storage credential set on the
   environment (the one go-live step).
3. **Templates to hand out.** The workspace uploads blank templates companies must complete;
   companies download them and upload the filled version against the matching requirement.
4. **AI completeness & quality check.** For a company's set, an AI pass that flags missing or
   likely-incomplete documents ("no signed financials for FY2025", "pitch deck missing traction")
   and suggests what to request next. Advisory only; the team decides.
5. **Filters & portfolio roll-up.** Filter companies by completeness, category gaps, sector,
   stage, readiness; a portfolio view of which companies are document-ready.

## Privacy
Documents are confidential. Files are stored privately (never a public URL), scoped to the
workspace, and reachable only through short-lived signed links to authorised team members.
Tenant isolation is the same as the rest of the platform.

## Data model (additive)
- `DataRoomRequirement(orgId, name, category, description?, required, sortOrder)`
- `DataRoomDocument(orgId, companyId, requirementId?, name, category, status, fileName,
  fileSize, contentType?, storageKey?, note?, uploadedById?)`
