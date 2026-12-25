# SlotVerify — Service Booking & QA Sandbox

> **A synthetic-data service booking demo built to demonstrate responsive UI engineering, input validation, API failure handling, keyboard accessibility, security controls, and reproducible QA.**

<p align="center">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict%20project%20checks-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Express-Mock%20API-222222?logo=express&logoColor=white" alt="Express mock API" />
  <img src="https://img.shields.io/badge/Data-SYNTHETIC-0F9D76" alt="Synthetic data" />
  <img src="https://img.shields.io/badge/Environment-Local%20Sandbox-6D5AE6" alt="Local sandbox" />
</p>

> **Safety notice:** This is a fictional academic practice project. The included service records and booking examples are synthetic. Do not enter real personal information, add production credentials, connect real customer accounts, or use this project as a live booking service.

---

## Contents

- [Project overview](#project-overview)
- [Demo capabilities](#demo-capabilities)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Data and audit workflow](#data-and-audit-workflow)
- [Getting started](#getting-started)
- [Available commands](#available-commands)
- [QA and validation](#qa-and-validation)
- [Security controls](#security-controls)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Submission checklist](#submission-checklist)

## Project overview

**SlotVerify** is a local service-booking and quality-assurance sandbox. It combines a small booking experience with a QA workspace so reviewers can inspect the input data, validation decisions, simulated API failures, and recorded test outcomes.

The project is designed around the assignment's central requirement:

**Test mobile responsiveness, keyboard accessibility, and failed requests before presenting the preview.**

### Assignment objectives

| Area | What the project demonstrates |
|---|---|
| Functional demo | Service discovery, slot selection, booking validation, synthetic confirmation |
| Data quality | CSV parsing, dictionary-based checks, missing-value and constraint detection |
| Responsive QA | Mobile, tablet, laptop, and desktop viewport checks |
| Keyboard QA | Focus visibility, keyboard navigation, dialog and menu dismissal |
| API resilience | Network, timeout, HTTP error, empty, invalid-schema, and slot-conflict states |
| Security | Input validation, safe errors, origin restrictions, security headers, CSV formula protection |
| Reproducibility | Separate source/working/output data and documented commands |

## Demo capabilities

### Booking experience

- Browse and search the available synthetic service catalog.
- Filter services by category.
- Inspect service information and available time slots.
- Submit a booking form with client-side and server-side validation.
- Receive a sandbox-only confirmation reference.
- Handle unavailable slots without showing a false confirmation.

### QA workspace

- Inspect the recorded validation cases and test outcomes.
- Review mobile viewport checks and keyboard test notes.
- Trigger controlled API fault scenarios in the service catalog.
- Review the original-to-output data audit.
- Export the recorded validation table as CSV.

### Simulated API failure modes

The local mock API supports controlled scenarios for:

- HTTP 500 server error
- HTTP 404 not found
- Request timeout
- Invalid response schema
- Empty service response
- Network unavailable (client-side simulation)
- HTTP 409 unavailable booking slot

These modes are for local testing only. They do not intentionally disrupt an external service.

## Technology stack

| Layer | Technology |
|---|---|
| UI | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Build tooling | Vite 8 |
| Icons | Lucide React |
| Sandbox API | Express 4 |
| Runtime configuration | dotenv |
| Unit tests | Node.js test runner + tsx |
| Browser QA | Headless Chromium / Playwright CLI (recorded run) |

Use a supported Node.js release for Vite 8 (Node.js 20.19+ or 22.12+ recommended) and npm.

## Architecture

```text
Browser
  |
  v
React + TypeScript UI
  |-- Overview / Services
  |-- Booking / Confirmation
  |-- QA Report
  |-- Data & Security Audit
  |
  v
src/services/api.ts
  |-- request timeout
  |-- HTTP error mapping
  |-- response-shape checks
  |
  v
Express sandbox API (server.ts)
  |-- /api/health
  |-- /api/services
  |-- /api/services/:serviceId
  |-- /api/data-audit
  |-- /api/bookings
  |
  v
Synthetic CSV source + in-memory booking state
```

The API is a mock sandbox. Booking records are held in process memory and are cleared when the server restarts.

## Repository structure

```text
.
├── data/
│   ├── original/
│   │   ├── practice-data.csv
│   │   ├── data-dictionary.csv
│   │   └── validation-template.csv
│   ├── working/
│   │   └── practice-data-working.csv
│   └── outputs/
│       └── validation-results.csv
├── reports/
│   ├── QA-REPORT.md
│   ├── SECURITY.md
│   └── TEST-SUMMARY.md
├── src/
│   ├── components/
│   ├── data/
│   ├── services/
│   ├── types/
│   └── utils/
├── public/
├── server.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
└── .gitignore
```

## Data and audit workflow

### Required input schema

The project keeps the assignment field names and units:

| Field | Type | Unit / format | Validation intent |
|---|---|---|---|
| `service_id` | String | `SRV-000` | Required, unique identifier |
| `name` | String | — | Required, 3–80 characters |
| `duration_min` | Integer | Minutes | Required, 15–480 |
| `price` | Number | USD | Required, greater than 0 and at most 10,000 |
| `available_slot` | Datetime string | `YYYY-MM-DDTHH:mm` | Required, valid calendar date/time |

### Original-to-output workflow

```text
Original synthetic CSV files (preserved)
              |
              v
       Input inspection
              |
              v
   Data dictionary verification
              |
              v
    Separate working CSV copy
              |
              v
   Validation and anomaly audit
              |
              v
     Booking demo + mock API
              |
              v
 Mobile / keyboard / API-failure QA
              |
              v
 Recorded results + QA reports
              |
              v
      Local sandbox preview
```

### Synthetic baseline notice

The original assignment attachments were not available in the development workspace. Therefore, the repository contains clearly labeled synthetic baseline datasets with 24 records and the five required fields. The baseline includes intentionally invalid examples for validation practice.

- 18 rows are recorded as valid.
- 6 rows are flagged for missing values, invalid constraints, duplicate identifiers, or malformed slot data.
- Original values are preserved in `data/original/`.
- Audit annotations are stored separately in `data/working/`.
- Recorded test results are stored in `data/outputs/validation-results.csv`.

No missing or invalid source value should be silently replaced.

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/Muhammad-Abdullah123/SWYNEX-Test-and-deploy.git
cd SWYNEX-Test-and-deploy
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the local environment

Copy `.env.example` to `.env` if local overrides are needed.

Default local values:

```env
APP_URL=http://localhost:3000
ALLOWED_ORIGIN=http://localhost:3000
PORT=3000
NODE_ENV=development
```

Do not put real secrets or personal information in this file. The sandbox does not require an API key.

### 4. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The Express server hosts the Vite development middleware and local mock API.

## Available commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local Express + Vite development server |
| `npm test` | Run validation and booking unit tests |
| `npm run lint` | Run TypeScript type checking |
| `npm run build` | Build the frontend and bundle the Express server |
| `npm start` | Start the compiled server after a successful build |
| `npm run preview` | Preview the static Vite bundle only; it does not provide the Express API |
| `npm run clean` | Remove generated build output |

### Recommended verification sequence

```bash
npm install
npm test
npm run lint
npm run build
npm start
```

Run the commands in order. A successful typecheck or build does not replace browser QA.

## QA and validation

The committed QA records report the following results from the documented local run on 2026-12-25.

| Test area | Recorded result | Notes |
|---|---:|---|
| Data validation | 4 PASS | Valid, missing, constraint, duplicate/format cases |
| Unit tests | 11/11 PASS | Validation and booking logic |
| Mobile | 2 PASS | 320, 375, 390, 768, 1024, 1440 px |
| Keyboard | 2 PASS | Navigation, focus, Escape, form feedback |
| API failure handling | 3 PASS | Error, timeout, schema, empty and conflict cases |
| Security | 1 PASS | Headers, sanitization and CSV safety |
| Automated axe audit | NOT RUN | Dependency not installed in the recorded run |

**Recorded summary:** 14 documented QA cases: 13 PASS and 1 NOT RUN. These are the repository's recorded results, not a claim that the tests have been rerun by a later reviewer.

### Three core validation examples

| Case | Expected result | Recorded observation |
|---|---|---|
| Valid service (SRV-001) | Accept and display valid service | Parsed as VALID with no issues |
| Missing values (SRV-008, SRV-021) | Flag missing values; do not invent replacements | Empty values preserved and rows excluded |
| Constraint violations (SRV-015, SRV-019) | Reject negative price / zero duration | Both flagged OUT_OF_RANGE |

### QA evidence files

- [Validation results CSV](data/outputs/validation-results.csv)
- [QA report](reports/QA-REPORT.md)
- [Test summary](reports/TEST-SUMMARY.md)
- [Security overview](reports/SECURITY.md)
- [Original practice data](data/original/practice-data.csv)
- [Data dictionary](data/original/data-dictionary.csv)
- [Validation template](data/original/validation-template.csv)
- [Working data copy](data/working/practice-data-working.csv)

**Screenshot evidence note:** The recorded report references local `.playwright-cli/` screenshots. That directory is ignored by Git and is not included in the current tracked repository tree. Regenerate and publish reviewer-safe screenshots in a tracked evidence directory before treating those image references as downloadable repository evidence.

## Security controls

The sandbox includes:

- Synthetic-only sample data and in-memory booking records.
- Client and server input validation.
- Safe text handling and React's escaped rendering.
- JSON request body size limit.
- Safe API error responses without stack traces.
- Security headers and disabled Express identification header.
- Explicit same-origin / configured-origin checks for browser API requests.
- CSV formula-prefix neutralization for exported values.
- Environment-file exclusions in Git.

The origin check does not replace authentication, authorization, or a complete CSRF strategy. Requests without an `Origin` header are permitted for local command-line testing. This is acceptable only within the stated unauthenticated sandbox scope.

For hosted previews behind a reverse proxy, configure `ALLOWED_ORIGIN` to the exact public origin. Do not rely on arbitrary forwarded-host headers.

See [reports/SECURITY.md](reports/SECURITY.md) for the detailed security scope and limitations.

## Deployment

This repository is intended for local or isolated sandbox use.

### Production-style local build

```bash
npm install
npm run build
npm start
```

The build produces:

- `dist/` — static frontend bundle
- `server.js` — bundled Express application entry point

The compiled server serves the frontend and the mock API from the same origin. Keep the environment configured for the intended sandbox host.

Do not connect production databases, payment services, customer accounts, or real credentials. Do not describe the project as a production booking platform.

## Known limitations

1. The supplied source attachments were unavailable; the repository uses a documented synthetic replacement dataset.
2. The recorded automated axe accessibility scan is NOT RUN.
3. Browser QA was recorded using Headless Chromium only; Firefox and Safari were not included.
4. Browser screenshots referenced in the report are not currently tracked because `.playwright-cli/` is ignored.
5. Bookings are stored in memory and reset when the process restarts.
6. There is no authentication, persistent database, rate limiting, payment integration, or production monitoring.
7. A dependency lockfile and automated CI workflow should be added to strengthen reproducible installation and pull-request checks.

## Submission checklist

- [x] Synthetic input data and data dictionary included.
- [x] Original data separated from the working copy.
- [x] Validation results CSV included.
- [x] README, QA report, test summary, and security report included.
- [x] Mobile, keyboard, and failed-request cases documented.
- [x] At least three data validation cases recorded.
- [ ] Publish browser screenshots in a tracked evidence directory.
- [ ] Add and run automated axe accessibility checks.
- [ ] Add a package lockfile and CI workflow.
- [ ] Re-run the full test sequence after future code changes.

---

<p align="center">
  <strong>SlotVerify — Test carefully. Validate honestly. Deploy safely.</strong><br/>
  <sub>Academic practice project · Synthetic data · Local sandbox only</sub>
</p>
