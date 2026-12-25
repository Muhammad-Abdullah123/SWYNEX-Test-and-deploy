# SlotVerify — Service Booking & QA Testing Sandbox

> **SYNTHETIC DATA NOTICE:** This is a fictional academic practice project running strictly in a local/sandbox environment. All 24 service records, booking confirmations, and customer inputs are `SYNTHETIC`. Do not enter real personal information or connect production accounts.

## 1. Overview & Objectives

SlotVerify demonstrates a responsive, keyboard-accessible, security-hardened Service Booking demo paired with a dark QA Test Report Dashboard (`Preview` / `Report` workspace) displaying actual recorded test evidence.

## 2. Key Features

- **Landing / Booking Overview** — live summary metrics and featured validated services.
- **Available Services** — search, category filtering, loading skeletons, empty states, and interactive QA fault simulator.
- **Service Details Dialog** — slot selection with keyboard `Escape` support.
- **Booking Form & Confirmation** — strict client + server validation, synthetic acknowledgment, 409 conflict handling, and copyable `SBX-*` confirmation reference.
- **QA Test Report Dashboard** — split-pane suite selector, summary meters, pass-rate breakdown, searchable validation table, and safe CSV export (`validation-results.csv`).
- **Data Audit & Security View** — original-to-output workflow, dictionary constraints, all 24 original vs working rows, and security controls.

## 3. Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide icons, Vite 8
- **Backend (Mock Sandbox API):** Express 4 (`server.ts`)
- **Testing:** Node.js built-in test runner (`node:test` via `tsx`) and Headless Chromium (`playwright-cli`)

## 4. Directory Structure

```
├── data/
│   ├── original/
│   │   ├── practice-data.csv          # Preserved 24-row SYNTHETIC baseline
│   │   ├── data-dictionary.csv        # Field types, units & constraints
│   │   └── validation-template.csv    # Preserved template schema
│   ├── working/
│   │   └── practice-data-working.csv  # Non-destructive audit copy
│   └── outputs/
│       └── validation-results.csv     # Actual executed test outcomes
├── reports/
│   ├── QA-REPORT.md
│   ├── SECURITY.md
│   └── TEST-SUMMARY.md
├── src/
│   ├── components/                    # UI screens, navbar, modal & states
│   ├── data/recordedQaResults.ts      # Recorded QA outcomes backing the dashboard
│   ├── services/api.ts                # Timeout-guarded & schema-validated API client
│   ├── types/booking.ts               # Shared TypeScript interfaces
│   └── utils/                         # Pure validation, booking logic & *.test.ts
├── server.ts                          # Local Express mock API & security middleware
├── .env.example                       # Placeholder-only config template
└── package.json
```

## 5. Datasets & Missing Source Notice

The original assignment CSV attachments were not present in the workspace. Clearly labeled `SYNTHETIC` baseline files were placed in `data/original/` and preserved read-only. They intentionally include 18 valid records and 6 audit anomalies (`SRV-008` missing duration, `SRV-015` negative price, two duplicate `SRV-019` rows including zero duration, `SRV-021` missing name, and `SRV-022` malformed slot). No missing or invalid value is silently replaced.

## 6. Installation, Development & Testing Commands

```bash
# Install dependencies
npm install

# Run local dev server (Express mock API + Vite SPA on http://localhost:3000)
npm run dev

# Run deterministic unit tests
npm test

# Type-check and build production bundle
npm run lint
npm run build
```

## 7. Original-to-Output Workflow

`Original synthetic CSVs (read-only)` → `Input inspection` → `Data dictionary check` → `Separate working copy` → `Pure validation suite` → `React + Express sandbox` → `Mobile viewport checks (320px–1440px)` → `Keyboard checks` → `Failed-request simulation` → `Recorded evidence & reports` → `Verified local build`.

## 8. QA Results & Reports

- Full findings: `reports/QA-REPORT.md`
- Security controls & limitations: `reports/SECURITY.md`
- Executive summary: `reports/TEST-SUMMARY.md`
- Machine-readable results: `data/outputs/validation-results.csv`

## 9. Known Limitations

- `axe-core` automated scanning was not run (`NOT RUN`) because the package is not installed in this container.
- Cross-browser checks used Headless Chromium only.
- Bookings persist in memory only for the active sandbox session.
