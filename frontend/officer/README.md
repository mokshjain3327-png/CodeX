# Scheme Sahayak — Officer Frontend

Officer Intelligence Portal for **Scheme Sahayak** (Team CodeX — CyberStrike 2026 ROOT PROBE, PS04 Public Welfare Schemes).

Supports **Post-Matric SC Scholarship** and **PM-KISAN** officer workflows using a zero-data-first, strictly typed React + TypeScript architecture.

## Key Capabilities

- **Zero-Data-First Architecture**: Starts with an empty operational dataset (`0` counts, empty tables, explicit no-data chart states). Never fabricates silent fallback records when API requests fail.
- **Dual Isolated Data Adapters**:
  - **Demo Mode (`DemoOfficerAdapter`)**: Starts empty, supports explicit **Load Demo Data** and **Reset Demo Data** with confirmation dialogs, and simulates officer decisions, root-cause clustering, escalations, audit logging, and notice drafting in memory.
  - **API Mode (`ApiOfficerAdapter`)**: Connects to the Spring Boot backend via `VITE_API_BASE_URL` with request cancellation, duplicate-submission locks, and stale-response protection.
- **Six Operational Sections (`/officer/*` compatible)**:
  - **Overview**: Dynamic KPI cards (clickable drill-down to filtered queue), derived processing trends, mutually exclusive status distribution donut chart, root-cause bar summary, recurring cluster highlights, and recent applications.
  - **Applications**: Search by applicant name or ID, multi-faceted filters (scheme, status, institute, processing stage, date range, delayed-only), sorting (oldest pending first, stage wait, submission date), pagination, and page-size selector.
  - **Case Details & Simulated Decisions**: Applicant metadata, stage-entry waiting duration, document checklist, rule-wise assessment (`MET`, `NOT_MET`, `NEEDS_VERIFICATION`) with official portal links, chronological history, and simulated Accept / Return (with mandatory reason code) workflows.
  - **Root-Cause Intelligence**: Groups return events by scheme, institute (where applicable), reason code, stage, and period; counts distinct affected applications separately from total return events; supports configurable provisional thresholds and evidence inspection without causal overclaims.
  - **Escalation Management**: Tracks unresolved applications exceeding stage-entry SLA thresholds while excluding `Completed` and `Verified` cases.
  - **Institute Notices**: Simulated notice drafting using deterministic templates (or simulated AI-assisted drafting when enabled), editable drafts, non-fabricated recipient metadata, and simulated dispatch history.
  - **Audit History**: Searchable, filterable, paginated audit trail linking back to case details.
- **Public and Authentication-ready Website**:
  - `/` provides the responsive Scheme Sahayak public homepage.
  - `/officer/login` provides validated officer login, password visibility, loading/error states and explicitly labelled demo access.
  - Protected `/officer/*` routes preserve the intended destination and require a backend-verified officer session or a separate demo session.
  - Logout clears the active session; real authentication remains dependent on the Spring Boot contract documented in `INTEGRATION.md`.

## Local Development Commands

```powershell
# 1. Install dependencies cleanly
npm.cmd ci

# 2. TypeScript type-check
npx tsc --noEmit

# 3. Run local development server (restricted to localhost)
npm.cmd run dev -- --host 127.0.0.1

# 4. Build production bundle
npm.cmd run build
```

## Documentation

- Backend API expectations and adapter contracts are documented in [`INTEGRATION.md`](./INTEGRATION.md).
- Authentication and API environment variables are documented in [`INTEGRATION.md`](./INTEGRATION.md).
