# Backend Integration Guide — Scheme Sahayak Officer Frontend

This document defines the provisional HTTP/JSON integration boundary between the Officer Frontend (`src/services/apiAdapter.ts`) and the shared Spring Boot backend.

> **Important:** Do not treat the endpoint paths below as frozen production contracts until finalized with the backend team. All paths are centralized in `src/config/appConfig.ts` (`PROVISIONAL_ENDPOINTS`).

## 1. Environment Configuration

Configure `.env.local` based on `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_DEFAULT_DATA_MODE=api
```

If `VITE_API_BASE_URL` is blank, the frontend automatically starts in empty **Demo Mode**.

## 2. Provisional Backend Endpoints

| Capability | Method | Provisional Path | Request / Response Notes |
| --- | --- | --- | --- |
| Fetch applications | `GET` | `/api/officer/applications` | Returns `ApplicationRecord[]` (`institute` must be `null` for `PM-KISAN`) |
| Submit officer decision | `POST` | `/api/officer/applications/{id}/decision` | Body: `{ applicationId, decision: "ACCEPT" \| "RETURN", reasonCode?, notes?, officerId }`; returns `{ application, auditEvent }` |
| Fetch audit history | `GET` | `/api/officer/audit-events` | Returns `AuditEvent[]` |
| Fetch backend capabilities | `GET` | `/api/officer/capabilities` | Returns `{ aiDraftingEnabled, ocrExtractionEnabled, noticeWorkflowSupported }` |
| List / send notices | `GET` / `POST` | `/api/officer/notices` | Optional; disabled in UI if `noticeWorkflowSupported` is `false` |

## 3. Data Contract Guarantees Expected from Backend

1. **PM-KISAN Institute Field**: `institute` must be `null` for direct-benefit schemes (`PM-KISAN`).
2. **Stage-Entry Timestamps**: `stageEnteredAt` (ISO-8601) must reflect when the application entered its current `stage`, separate from `submittedAt`, so SLA escalations remain accurate.
3. **Rule Assessment States**: `ruleAssessments[].state` must be one of `"MET" | "NOT_MET" | "NEEDS_VERIFICATION"`. Missing evaluations should omit fabricated outcomes or use `"NEEDS_VERIFICATION"`.
4. **Authoritative Transitions & Audit**: In API mode, state transitions, return-event persistence, and audit event creation are authoritative on the backend; the frontend refreshes workspace state after each confirmed decision.
5. **Error Handling**: Non-2xx responses return JSON `{ message?: string, error?: string }`. The frontend displays explicit error/stale states and never falls back silently to synthetic demo fixtures.
