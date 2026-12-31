<img src=".github/astifo/banner.svg" alt="Nivara · Astifo" title="Scout with the Astifo butterfly clasp" width="100%">

# Nivara · Chennai response desk

Nivara helps coordinators practise triage during a Chennai monsoon exercise. Record an incident, match a qualified team, compare centres with space for everyone and track supplies. The dashboard and API share persistent state across browser sessions.

**Training only.** No agency is notified. Dispatch incidents, teams, stock and occupancy are simulated. The Chennai tab uses published planning records. Never enter personal information. Distance is straight-line proximity, with no information about road closures, shelter safety or travel time.

## Hosted desk

Open the [Cloudflare deployment](https://nivara-chennai.astifohub.workers.dev). See [operations and MFA](OPERATIONS.md) for account setup, deployment checks and data limitations. Hosted and local accounts are separate.

## Local setup

Use Node 24 and npm 11. Tested on Windows with Node 24.13.1. The bundled node:sqlite API is experimental in this runtime. From the repository root run

```sh
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend test
npm --prefix frontend run build
cd backend
node setup.cjs create coordinator RELIEF_ADMIN
npm start
```

Provision one username per operator. The setup command writes a random personal key to backend/.env.coordinator.personal. Enroll the accompanying .personal.totp seed in a separate authenticator. Transfer both factors privately and separately, then remove the staging copies. Never commit or share personal keys. Repeat with a unique username and RELIEF_ADMIN, DISPATCHER or AUDITOR. From backend, run node setup.cjs disable coordinator to revoke access or node setup.cjs rotate coordinator to issue a replacement. Rotation reactivates disabled accounts. Both invalidate existing sessions. Remove any previous personal file before rotation.

The server keeps credential and session digests in SQLite. Sessions expire at restart or after two hours and use an encrypted Secure, HttpOnly, SameSite=Strict cookie. Use HTTPS outside loopback. Legacy shared keys are ignored. Keep PORT at 4000. Set DB_PATH to select a persistent, access-controlled SQLite file on local disk. Use the same file for provisioning and serving. Never run multiple replicas against separate files.

In a second terminal from the repository root run

```sh
npm --prefix frontend start -- -H 127.0.0.1
```

Open [the desk](http://127.0.0.1:3000). Keep both services on loopback. The API health check is at http://127.0.0.1:4000/health.

## Exercise

1. Sign in as dispatcher. Select Adyar. Its nearest centre lacks nine spaces, so the desk lists other options with room for the entire group.
2. Choose a centre and assign a transport team. The server checks skill, availability and capacity inside a SQLite write transaction. An assignment immediately counts the group against the selected centre.
3. Resolve the case to release the team. The group still occupies the centre. A relief administrator records departures under Resources with a negative adjustment and reason. Administrators can also dispatch and update supplies.
4. Sign in as auditor to review the desk and the latest 50 actions without editing. The dashboard polls every five seconds while visible. Search by area, ID, status, type or priority.

## Chennai planning data

The Chennai tab loads a separate static index on demand. Filter 215 published centres by zone, ward or minimum capacity. Switch to the 75 historical inundation entries to review the same zone. Each row links to a source page. No official record becomes a dispatch destination automatically.

The 2025 sources are the [GCC relief register](https://www.chennaicorporation.gov.in/gcc/pdf/Relief_Center_details.pdf) and the [City Disaster Management Plan](https://www.chennaicorporation.gov.in/gcc/pdf/cdmp.pdf#page=120), pages 120–123. Download both privately and run python frontend/import_gcc.py path/to/register.pdf path/to/plan.pdf with PyMuPDF. Review the diff against both originals before updating the snapshot. The converter omits officials and telephone columns and rejects changed row counts. Do not commit source PDFs.

## Architecture and checks

Next.js 16, React and Zustand use a same-origin proxy to Express. POST /api/emergency/session exchanges a username and personal key for a revocable session cookie. Authenticated reads include GET /api/emergency/board and /pending under the same prefix. POST /api/spatial/nearest-shelters ranks eligible centres. POST requests, assignments and resolve under /api/emergency require dispatch privileges. POST occupancy and inventory require administrator privileges. All writes use parameterized SQLite statements. The six Oracle modules in database remain an independent schema reference.

Run npm --prefix backend test for API, persistence, authorization, concurrency and capacity checks. Run npm --prefix frontend run lint for Biome diagnostics and npm --prefix frontend run build for the production build and type checks. Run npm audit in each package. With both builds complete, Python Playwright and Chrome installed, and ports 3100 and 4000 free, run python frontend/smoke.py for a desktop and mobile flow using an isolated temporary database.

## Private repository security checks

Pull requests to main and pushes to main or develop run three independent jobs. Semgrep Community Edition scans tracked JavaScript, TypeScript, Python and workflow files on the runner with registry rules, metrics off and a coverage check. Gitleaks checks fetched Git history with redacted output. The build job runs the dependency audits, lint, type checks, tests and SQL file checks. Resolve findings before merging. Avoid posting sensitive scan output in issues.

Semgrep CE analyzes flows within a function. Review data crossing service, module and function boundaries separately. GitHub-hosted CodeQL on this private repository requires an eligible GitHub Code Security plan. GitHub Actions minutes still count toward the account quota.

## Operational limits

The hosted and local desks are for exercises. Before operational use, arrange agency identity federation, agency-authorized data feeds, verified shelter availability, independent safety review, backups and recovery drills. No live dispatch, offline synchronization or routing service is connected.

## 6. Proprietary License & Trademark Notice

Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.  
This software, database architecture, and the **Nivara** trademark are strictly proprietary. Unauthorized duplication, modification, redistribution, or commercial use without prior written consent is strictly prohibited. See [LICENSE](./LICENSE) for terms.

---

<p align="center"><a href="https://github.com/astifo"><img src=".github/astifo/signoff.svg" width="300" alt="Made with 🤍 by Astifo"></a></p>
