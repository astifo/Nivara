<img src=".github/astifo/banner.svg" alt="Nivara · Astifo" width="100%">

# Nivara · Chennai response desk

Nivara helps coordinators practise triage during a Chennai monsoon exercise. Record an incident, match a qualified team, compare centres with space for everyone and track supplies. The dashboard and API share persistent state across browser sessions.

**Training only.** No agency is notified. All incidents, coordinates, teams, centres, stock and occupancy counts are fictitious. The [Greater Chennai Corporation disaster management directory](https://www.chennaicorporation.gov.in/gcc/pdf/CDMP%20DIRECTORY%202026.pdf#page=18) informs area names only. Never enter personal information. Distance is straight-line proximity, with no information about road closures, shelter safety or travel time.

## Local setup

Use Node 24 and npm 11. Tested on Windows with Node 24.13.1. The bundled node:sqlite API is experimental in this runtime. From the repository root run

```sh
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend test
npm --prefix frontend run build
cd backend
node setup.cjs
npm start
```

Run setup once. It creates a private local .env without overwriting an existing file. Keep JWT_SECRET private. RELIEF_ADMIN_KEY, DISPATCHER_KEY and AUDITOR_KEY are independent random sign-in keys. Use the value for your exercise role from backend/.env, without the variable name. Sessions expire after two hours. Rotate JWT_SECRET and restart to invalidate outstanding tokens. Leave PORT at 4000 for the Next.js proxy. DB_PATH optionally selects a separate SQLite file.

In a second terminal from the repository root run

```sh
npm --prefix frontend start -- -H 127.0.0.1
```

Open [the desk](http://127.0.0.1:3000). Keep both services on loopback. The API health check is at http://127.0.0.1:4000/health.

## Exercise

1. Sign in as dispatcher. Select Adyar. Its nearest centre lacks nine spaces, so the desk lists other options with room for the entire group.
2. Choose a centre and assign a transport team. The server checks skill, availability and capacity inside a SQLite write transaction. An assignment immediately counts the group against the selected centre.
3. Resolve the case to release the team. The group still occupies the centre. A relief administrator records departures under Resources with a negative adjustment and reason. Administrators can also dispatch and update supplies.
4. Sign in as auditor to review the desk and the latest 50 actions without editing. The dashboard polls every 15 seconds while visible. Search by area, ID, status, type or priority.

## Architecture and checks

Next.js 15, React and Zustand use a same-origin proxy to Express. POST /api/emergency/session exchanges a role key for a bearer token. Authenticated reads include GET /api/emergency/board and /pending under the same prefix. POST /api/spatial/nearest-shelters ranks eligible centres. POST requests, assignments and resolve under /api/emergency require dispatch privileges. POST occupancy and inventory require administrator privileges. All writes use parameterized SQLite statements. The six Oracle modules in database remain an independent schema reference.

Run npm --prefix backend test for API, persistence, authorization, concurrency and capacity checks. Run npm --prefix frontend run build for the production build and type checks. Run npm audit in each package. With both builds complete, Python Playwright and Chrome installed, and ports 3100 and 4000 free, run python frontend/smoke.py for a desktop and mobile flow using an isolated in-memory database.

## Operational limits

For exercises on one trusted machine only. Shared role keys identify roles, not individuals. Before operational use, arrange individual authentication, agency-authorized data feeds, verified shelter availability, independent safety review, backups and recovery drills. No live dispatch, offline synchronization or routing service is connected.

## 6. Proprietary License & Trademark Notice

Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.  
This software, database architecture, and the **Nivara** trademark are strictly proprietary. Unauthorized duplication, modification, redistribution, or commercial use without prior written consent is strictly prohibited. See [LICENSE](./LICENSE) for terms.

---

<p align="center"><a href="https://github.com/astifo"><img src=".github/astifo/signoff.svg" width="300" alt="Made with 🤍 by Astifo"></a></p>
