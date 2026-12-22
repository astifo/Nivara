<img src=".github/astifo/banner.svg" alt="Nivara · Astifo" width="100%">

# Nivara (निवारा) — Next-Gen Secure Disaster Response & Coordination Platform

## Problem and scope

During disaster response, coordinators need to compare urgent incidents, teams, supplies and nearby shelters. Nivara demonstrates these decisions with sample data and provides an Oracle schema for exploring the underlying transaction and access rules.

## Features, implementation and technology stack

| Capability | Technology and source | Behavior |
| --- | --- | --- |
| Triage and resources | Next.js, TypeScript and frontend/store/useDisasterStore.ts | Local Zustand state drives queue, assignments, inventory and occupancy displays. |
| Request handling | Express, Zod and backend/src/controllers/emergencyController.ts | The emergency routes validate requests and simulate registration and assignment IDs. |
| Shelter lookup | backend/src/routes/spatialRoutes.ts | Compares coordinates against predefined locations. |
| Relational design | Oracle SQL and PL/SQL in database/01 through 06 | Defines records, seed data, queries, procedures, role views and distance calculations separately from the demo API. |

### Workflow

```mermaid
flowchart LR
    A["Sample incident"] --> B["Review queue"] --> C["Compare shelter capacity"] --> D["Simulate assignment"]
```

### Usage and verification

Use the setup section with a disposable database and synthetic data. Compare the queue before and after a demo assignment. Check the emergency and spatial routes separately. Verify persistence with an independent database query before claiming a durable write.

### Integration boundary

The Express server mounts /api/emergency and /api/spatial. Compare POST /requests, POST /assignments and GET /pending under the first prefix with POST /nearest-shelters under the second. Use only fictitious incident coordinates. Local role selection demonstrates UI behavior and cannot establish server authorization.

### Limitations and next steps

The dashboard state, emulated API operations and Oracle scripts are separate demonstrations. A distance ranking cannot establish route safety. Do not use this prototype for real emergency dispatch or enter real victim data.

Validate persistence, role boundaries and concurrent capacity changes in a controlled environment before any operational use.

## 1. System Architecture Overview

The diagram shows the intended integration. The current prototype uses local state and simulated API responses.

```mermaid
graph TD
    subgraph Frontend [Next.js 14+ Command Center]
        UI[Tailwind CSS & Framer Motion UI]
        State[Zustand Real-time Dispatch Store]
        GeoUI[Geospatial Haversine Route Visualizer]
    end

    subgraph Backend [DevSecOps Secure API Gateway]
        Helmet[Helmet Security Headers]
        RateLimit[Express IP Rate Limiter]
        JWT[JWT Bearer & RBAC Guard]
        Sanitizer[Zod Schema & Anti-SQLi Sanitizer]
    end

    subgraph Database [Oracle 21c Enterprise Core - BCNF Normalized]
        DDL[(16 BCNF Tables & Sequences)]
        Triggers{Disjoint EER Subtype Triggers}
        SyncTrg{Status Synchronization Triggers}
        MaskingView[vw_victim_masked Zero-Trust View]
        Spatial[Haversine Spatial Routing Engine]
    end

    UI --> State
    State --> GeoUI
    State --> Helmet
    Helmet --> RateLimit --> JWT --> Sanitizer
    Sanitizer --> Database
    Database --> MaskingView
    Database --> Spatial
```

### Database Design & BCNF Normalization
The core schema models 16 strongly typed relational entities normalized to **Boyce-Codd Normal Form (BCNF)**, ensuring that every functional determinant is a candidate key and eliminating update, insertion, and deletion anomalies.

* **Core Incident Cluster:** `LOCATION`, `DISASTER`, `AFFECTED_ZONE`, `VICTIM`, `EMERGENCY_REQUEST`.
* **Enhanced Entity-Relationship (EER) Specialization:** `FLOOD`, `EARTHQUAKE`, and `CYCLONE` inherit from `DISASTER` under a **Disjoint Total Specialization** hierarchy, enforced at runtime via Oracle PL/SQL triggers (`trg_flood_type`, `trg_earthquake_type`, `trg_cyclone_type`).
* **Tactical Operations:** `RESPONSE_TEAM`, `TEAM_MEMBER`, `RESCUE_ASSIGNMENT`, `RESCUE_OPERATION`.
* **Logistics & Relief Inventory:** `SHELTER`, `MEDICAL_CAMP`, `"RESOURCE"`, `RESOURCE_DISTRIBUTION`.
* **Surrogate Key Generators:** 13 dedicated Oracle sequences (`seq_location` through `seq_dist`) eliminate primary key contention during concurrent emergency intake.

---

## 2. Modularized Database Architecture

All database scripts are cleanly modularized in the [`database/`](./database/) directory:

| Script | Purpose & Capabilities |
| :--- | :--- |
| [`01_schema_ddl.sql`](./database/01_schema_ddl.sql) | DDL table creations, composite foreign keys, sequences, and check constraints. Oracle reserved keyword safe (`"RESOURCE"`). |
| [`02_seed_data_dml.sql`](./database/02_seed_data_dml.sql) | Production-ready seed data modeling disaster response scenarios across Tamil Nadu sectors (Tambaram, Cuddalore, Chennai). |
| [`03_core_queries.sql`](./database/03_core_queries.sql) | 25 complex analytical queries covering multi-table joins, aggregations, set operations (`UNION`), and EER subtype projections. |
| [`04_advanced_plsql.sql`](./database/04_advanced_plsql.sql) | Parameterized stored procedures (`register_emergency_request`, `assign_response_team`, `distribute_resource`), deterministic function (`get_shelter_availability`), status sync trigger (`trg_assignment_status`), and dispatch view (`vw_pending_emergencies`). |
| [`05_security_rbac.sql`](./database/05_security_rbac.sql) | Role-Based Access Control (`NIVARA_DISPATCHER`, `NIVARA_FIRST_RESPONDER`, `NIVARA_RELIEF_ADMIN`, `NIVARA_AUDITOR`) and Zero-Trust Victim PII Data Masking. |
| [`06_spatial_routing.sql`](./database/06_spatial_routing.sql) | PL/SQL implementation of the Haversine great-circle distance algorithm for nearest shelter and medical camp proximity routing. |

---

## 3. Security Posture & DevSecOps Engineering

Nivara enforces a **Zero-Trust, Defense-in-Depth** security framework to guard sensitive disaster data and reduce exposure:

### A. SQL Injection Elimination & Parameterized Stored Routines
* Dynamic SQL concatenation is strictly banned across all application tiers.
* Stored procedures accept strongly typed PL/SQL variables (`p_victim_id IN NUMBER`, `p_request_type IN VARCHAR2`), executing parameterized static SQL with native bind variables.
* The API gateway utilizes **Zod schemas** that validate input boundaries and actively reject SQL meta-character patterns (`--`, `;`, `/*`, `xp_`, `UNION`, `DROP`).

### B. Zero-Trust Victim PII Data Masking
Victim Personally Identifiable Information (PII) is protected using a dynamic redaction view [`vw_victim_masked`](./database/05_security_rbac.sql):
* **Phone Numbers:** Masked to reveal only the last 4 digits (e.g., `XXXXXX9999`).
* **Home Addresses:** Fully redacted to `[REDACTED RESIDENTIAL ADDRESS]`.
* **Full Names:** Truncated to first initial and surname token for non-administrative roles.

### C. Role-Based Access Control (RBAC)
Granular privileges are partitioned across dedicated Oracle database roles:
* `NIVARA_DISPATCHER`: Can triage requests, view masked victims, assign rescue teams, and inspect shelter vacancies.
* `NIVARA_FIRST_RESPONDER`: Restricted to updating field operation statuses and viewing incident locations.
* `NIVARA_RELIEF_ADMIN`: Authorized to manage inventories and execute `distribute_resource`.
* `NIVARA_AUDITOR`: Read-only access to anonymized reports and statistical views.

### D. Automated SAST & Security Pipeline
A GitHub Actions CI workflow ([`.github/workflows/security.yml`](./.github/workflows/security.yml)) automates:
* **Static Application Security Testing (SAST)** via GitHub CodeQL.
* **Dependency Auditing** (`npm audit --audit-level=high`).
* **Database Schema Verification** when preceding checks pass on configured branches.

---

## 4. Futuristic Vision & Geospatial Routing

### Haversine Geodesic Routing
During severe disasters, road telematics and network towers often fail. Nivara embeds a standalone spherical geodesic routing engine in PL/SQL using the **Haversine Great-Circle formula**:

$$\Delta\sigma = 2 \cdot \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$

$$d = R \cdot \Delta\sigma \quad (\text{where } R = 6371.0\text{ km})$$

The routing engine calculates an approximate straight-line distance from an emergency GPS coordinate to every available shelter and medical camp, sorting by:
1. **Physical Proximity ($\text{km}$)**
2. **Net Vacant Capacity ($\text{Capacity} - \text{Current Occupancy}$)**

### Interactive Command Center Frontend
The modern Next.js 14+ interface ([`frontend/`](./frontend/)) provides:
* **Live Incident Intake Modal:** Directly test and execute emergency registrations.
* **Geospatial Sector Switcher:** Instantly recalibrate evacuation distances for active Tamil Nadu relief sectors (Tambaram, Cuddalore, Chennai).
* **Dynamic Shelter Gauges:** Visual progress meters with color-coded warning thresholds ($>80\%$ occupancy triggers amber/red alerts).
* **Zustand State Store:** Local state store reflecting team dispatches and status updates.

---

## 5. Getting Started

### Database Setup (Oracle SQL\*Plus)
```bash
# Connect to your Oracle instance
sqlplus username@localhost:1521/XEPDB1

# Execute modules in sequential order
@database/01_schema_ddl.sql
@database/02_seed_data_dml.sql
@database/03_core_queries.sql
@database/04_advanced_plsql.sql
@database/05_security_rbac.sql
@database/06_spatial_routing.sql
```

### Frontend Dashboard Setup
```bash
cd frontend
npm install
npm run dev
# Dashboard launches at http://localhost:3000
```

### Backend API Setup
```bash
cd backend
npm install
npm run dev
# Secure REST API launches at http://localhost:4000
```

---

## 6. Proprietary License & Trademark Notice

Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.  
This software, database architecture, and the **Nivara** trademark are strictly proprietary. Unauthorized duplication, modification, redistribution, or commercial use without prior written consent is strictly prohibited. See [LICENSE](./LICENSE) for terms.

---

<p align="center"><a href="https://github.com/astifo"><img src=".github/astifo/signoff.svg" width="300" alt="Made with 🤍 by Astifo"></a></p>
