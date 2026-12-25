# Security Overview — SlotVerify Service Booking Sandbox

## Scope

SlotVerify is a **fictional local sandbox** designed for QA testing and academic demonstration. It does **not** connect to production services, real customer accounts, payment processors, or external databases.

## Applied Security Controls

1. **Synthetic Data Only**
   - All 24 baseline records in `data/original/practice-data.csv` and all session booking records are labeled `SYNTHETIC`.
   - The booking form requires explicit acknowledgment before submitting synthetic placeholder details.

2. **Secrets & Repository Hygiene**
   - Zero API keys, passwords, or access tokens are hardcoded in source files.
   - `.env.example` contains placeholder values only.
   - `.gitignore` excludes `.env*` (except `.env.example`), `node_modules/`, `dist/`, and `.playwright-cli/`.

3. **Input Validation & Sanitization**
   - Both the React booking form and the Express `POST /api/bookings` route validate required fields, formats (`SRV-000`, ISO local slot `YYYY-MM-DDTHH:mm`, email, phone), length bounds, and slot availability.
   - Control characters and angle brackets are stripped via `sanitizePlainText` before validation and transport.
   - React safely escapes rendered text; no `innerHTML` or `dangerouslySetInnerHTML` sinks are used.
   - Exported CSV cells neutralize leading spreadsheet formula characters (`=`, `+`, `-`, `@`, tab, CR).

4. **Safe API Error Handling**
   - Server responses use appropriate HTTP status codes (`200`, `201`, `400`, `403`, `404`, `409`, `500`, `504`).
   - Error payloads contain user-safe descriptions only — stack traces, environment variables, and filesystem paths are never returned to the client.
   - The API client enforces request timeouts via `AbortController` and verifies response shape (`isValidServicesPayload`) before rendering.

5. **Origin & Header Protections**
   - Express disables `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
   - Browser requests to `/api/*` are accepted only when the request origin matches the request's same origin or the explicitly configured `ALLOWED_ORIGIN` / `APP_URL` origin. Arbitrary localhost origins are not implicitly trusted.
   - Client-supplied `X-Forwarded-Host` is not used as an origin allowlist. Reverse-proxy deployments must configure their exact public origin with `ALLOWED_ORIGIN`.
   - JSON request body size is capped at `16kb`.
   - Requests without an `Origin` header remain allowed for local command-line testing; this is not authentication or authorization.

## Assumptions & Limitations

- No user authentication or role-based access control is included because the project brief explicitly prohibits unnecessary login or payment systems.
- Bookings live strictly in server process memory for the sandbox session and are never written to disk.
- Rate limiting and persistent audit logging would be required before adapting any part of this demo for a production environment.
