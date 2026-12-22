# Nivara deployment handoff

## Live environment

[Response desk](https://nivara-chennai.astifohub.workers.dev) runs the shared React interface on Cloudflare Workers with a managed APAC D1 database. Visit /health for a database connectivity check. The D1 database is separate from local SQLite and the Oracle reference modules. The hosted data starts with synthetic exercise scenarios. Keep real personal data out of this environment.

The desk refreshes every five seconds while visible. The Alerts tab checks the [NDMA feed](https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml) every minute and matches Chennai and சென்னை in headlines. A bulletin may be expired or omit a locality. Feed check time and bulletin issue time differ. An empty search cannot establish safety. No public, authenticated live occupancy feed was verified. The Chennai directory displays published capacity only. The Resources tab changes simulated counts only. No event sends emergency assistance.

## Accounts and MFA

Each operator needs a unique ID, a random personal key, and a time-based one-time password. Enroll the Base32 seed manually in an authenticator with SHA-1, six digits and 30-second intervals. Store the personal key separately in a password manager. Transfer each factor privately and remove the staging copies after enrollment. Never send credentials through issues or commit them. The generated .env.* files are ignored.

For hosted accounts run the following from edge with a Cloudflare CLI profile authorized for D1. Replace the sample ID and role. The register command submits only the digest and encrypted factor. The encryption key is the randomly generated personal key. A login code can only be used once. Session cookies expire after two hours. Sign-out removes the session.

```sh
node provision.mjs example-user AUDITOR
node register.mjs DATABASE_ID example-user
```

To revoke access, an authorized operator must delete the exact account in the D1 console using a parameterized username or a verified literal. Sessions cascade on delete. For recovery verify the operator independently, revoke the old account, then provision a fresh pair of factors. Available roles are AUDITOR, DISPATCHER and RELIEF_ADMIN. Use the minimum role needed.

## Release checks

Install from all three lockfiles with Node 24. Run the backend tests, frontend lint and build, and python frontend/smoke.py with Chrome and Playwright installed. Run npm run build and npm test from edge. The Worker build uses the frontend sources and the backend validators and parser. The edge test runs the bundled Worker against SQLite through a D1 adapter. CI has no production credentials.

Use the cf CLI from edge/node_modules/.bin. Check the selected Cloudflare account, database ID in cloudflare.config.ts and target name first. Preview new migrations with cf d1 migrations apply DATABASE_ID --dry-run and review SQL before applying. The initial migration loads synthetic examples. Build, run cf deploy --prebuilt --dry-run, verify bindings and uploaded files, then run cf deploy --prebuilt. Verify /health, unauthorized access, login, the alerts source timestamp and logout. Never overwrite live data with a local test database. A Worker rollback does not revert database migrations.

## Before operational use

Obtain an authorized, timestamped shelter status feed with stable identifiers, independent safety review, an agency escalation process, and tested backup recovery. Validate load and rate controls for actual staffing. The public app is an exercise environment. Never infer live shelter availability or route safety from the planning register.
