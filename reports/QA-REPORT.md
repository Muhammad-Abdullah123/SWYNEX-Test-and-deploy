# QA Report — SlotVerify Service Booking Sandbox

**Execution Date:** 2026-12-25  
**Environment:** Local Sandbox (`http://localhost:3000`)  
**Browser:** Headless Chromium via `playwright-cli`  
**Data Classification:** `SYNTHETIC` practice baseline only

## 1. Input Inspection Note

The workspace did not include pre-existing `practice-data.csv`, `data-dictionary.csv`, or `validation-template.csv` attachments. In accordance with assignment rules, clearly labeled `SYNTHETIC` baseline files containing 24 records and the 5 required fields (`service_id`, `name`, `duration_min`, `price`, `available_slot`) were placed inside `data/original/` and preserved read-only.

- `data/original/practice-data.csv` — 24 synthetic records (18 valid, 6 intentionally flawed for QA audit).
- `data/original/data-dictionary.csv` — field types, units, and constraints.
- `data/original/validation-template.csv` — original untouched template columns.
- `data/working/practice-data-working.csv` — separate working copy appending audit columns without silently replacing blank or invalid values.
- `data/outputs/validation-results.csv` — populated results matching the template schema.

## 2. Recorded Test Summary

- **Total documented cases:** 14
- **Executed:** 13 (`13 PASS`, `0 FAIL`)
- **Not Run:** 1 (`A11Y-003` automated `axe-core` scan — package not installed in sandbox)
- **Automated unit tests (`node:test` via `tsx`):** 11/11 passed (782ms)

## 3. Data Validation Findings

| Finding Type | Affected Rows | Handling |
|---|---|---|
| Missing `duration_min` | `SRV-008` | Preserved empty value, flagged `MISSING`, excluded from bookable catalog |
| Missing `name` | `SRV-021` | Preserved empty value, flagged `MISSING`, excluded from bookable catalog |
| Negative `price` (`-45.00`) | `SRV-015` | Preserved original value, flagged `OUT_OF_RANGE`, excluded |
| Zero `duration_min` (`0`) | `SRV-019` (first row) | Preserved original value, flagged `OUT_OF_RANGE`, excluded |
| Duplicate `service_id` | Both `SRV-019` rows | Both preserved for audit, flagged `DUPLICATE_ID`, excluded |
| Malformed `available_slot` | `SRV-022` (`invalid-slot-time`) | Preserved original string, flagged `INVALID_FORMAT`, excluded |

## 4. Mobile Responsiveness Results

| Viewport | `scrollWidth` | `innerWidth` | Horizontal Overflow | Header Height | Outcome |
|---|---:|---:|---|---:|---|
| 320 x 740 | 320 | 320 | No | 65px | PASS |
| 375 x 812 | 375 | 375 | No | 65px | PASS |
| 390 x 844 | 390 | 390 | No | 65px | PASS |
| 768 x 1024 | 768 | 768 | No | 65px | PASS |
| 1024 x 768 | 1024 | 1024 | No | 65px | PASS |
| 1440 x 900 | 1440 | 1440 | No | 65px | PASS |

## 5. Keyboard Accessibility & Error Handling Results

- **Keyboard checks:** Tab and Shift+Tab focus flow traversed controls cleanly with visible `#22D3EE` focus rings; `Escape` closed both `ServiceDetailModal` and the mobile navigation drawer.
- **Failed request simulation:** Verified `500`, `404`, `network`, `timeout`, `invalid-schema`, `empty`, and `409 unavailable-slot` directly in the running UI and via `curl`. None produced false booking confirmations or exposed stack traces. Switching back to Normal mode restored all 18 valid services.
- **Console check:** Zero console errors during normal browsing. The only console error lines recorded during the fault test run corresponded to the 3 intentional simulated HTTP 500, 404, and 409 responses.

## 6. Post-recording hardening note

After the recorded 2026-12-25 QA run, the API origin policy was tightened: arbitrary localhost origins are no longer implicitly trusted, client-supplied `X-Forwarded-Host` is no longer used for origin approval, and reverse-proxy deployments require an explicit configured public origin. The production start/build scripts were also corrected. The recorded results below predate these changes; rerun the relevant security, build, and smoke tests before treating the updated branch as fully verified.

## 7. Known Limitations

- Automated `axe-core` audit is marked `NOT RUN` because `axe-core` is not installed in `package.json`.
- Browser verification used Headless Chromium only (Firefox/Safari not installed in this container).
- Bookings are stored in memory only for local sandbox isolation and reset when the server restarts.
