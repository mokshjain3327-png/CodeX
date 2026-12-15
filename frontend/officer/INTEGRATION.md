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

## 4. Authentication Boundary — Backend Contract Required

The current Spring Boot branch does **not** expose a verified officer authentication contract in this frontend. The login screen therefore remains deliberately unavailable until the backend team supplies the environment variables below.

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_LOGIN_ENDPOINT=/api/auth/login
VITE_AUTH_SESSION_ENDPOINT=/api/auth/session
VITE_AUTH_LOGOUT_ENDPOINT=/api/auth/logout
```

The endpoint values may be absolute URLs or paths relative to `VITE_API_BASE_URL`. The frontend uses `credentials: "include"` and expects the backend to establish/revoke an HttpOnly session cookie. It does not store passwords or access tokens in browser storage.

### Required Authentication Endpoints

| Capability | Method | Frontend request | Required success response |
| --- | --- | --- | --- |
| Officer login | `POST` | `{ identifier, password, rememberMe }` | `{ officer: { id, name, role, email?, district? } }` |
| Current session | `GET` | No request body | `{ officer: { id, name, role, email?, district? } }` |
| Officer logout | `POST` | No request body | Any successful 2xx response |

### Authentication Safety Rules

1. **No hardcoded credentials**: the frontend never embeds officer IDs, passwords or secrets.
2. **No frontend authorization replacement**: route guards only improve navigation. Every officer mutation and data request must remain authorized by Spring Security on the backend.
3. **No session token storage**: authentication relies on a backend-managed HttpOnly cookie. The frontend stores only the non-secret officer display profile in memory.
4. **Explicit unavailable state**: if `VITE_AUTH_LOGIN_ENDPOINT` is blank, login displays “authentication is not configured” and does not pretend that login succeeded.
5. **Separate demo state**: `Enter Explicit Demo Access` creates a separate sessionStorage demo marker and is intentionally prevented from switching to API Mode.
6. **Logout confirmation**: if the logout endpoint is unavailable, the frontend clears local demo/auth state but explicitly reports that server-side session revocation was not confirmed.

Until the backend contract is finalized, do not assume a login path or response shape is active. The frontend integration boundary is ready for the exact contract above, but the backend endpoint remains a required dependency.
