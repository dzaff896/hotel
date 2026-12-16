# Framework Migration Plan

Source: static HTML/CSS/inline JavaScript in the package root.  
Target: Next.js App Router in the same package.  
Status: in progress.

## Dependency-ordered work

| ID | Work item | Source evidence | Target design | Depends on | Validation | Status |
|---|---|---|---|---|---|---|
| M1 | Establish Next.js package and app routes | No `package.json`; current entry is `index.html` | Add Next.js 16 App Router, React, TypeScript and `dev`/`build`/`start` scripts in this package; retain source files for dashboard rendering | None | `npm ci`, `npm run build`, dev server and browser route | done |
| M2 | Add MySQL persistence schema and connection | No database or user table | Add `hotel_roles` / `hotel_users` schema and a typed MySQL connection with local environment configuration | M1 | Created local `hotel` schema and three roles; created least-privilege `hotel_app` account; verified application DB connection | done |
| M3 | Implement credential authentication | No login/authentication | Auth.js Credentials provider, server-side email/password validation, bcrypt hashes and an 8-hour JWT session containing the account role | M2 | Signed into the app using each of the three MySQL accounts; confirmed successful logout and role claim display | done |
| M4 | Add branded login and role-gated hotel entry | Existing dashboard is the public static entry | Add blue/white/yellow Next.js login; protect dashboard; display role-specific duties; gate tabs and actions: Admin full, Manager operations/history, Resepsionis room/guest/check-in/out/cashier | M1, M3 | Browser verified duty lists and exact tabs for all roles; Manager history remains available without reset controls; Admin settings/reset available; policy unit tests pass | done |
| M5 | Provision staff accounts and setup instructions | No account management or bootstrap process | Add hidden-password account creation CLI, `.env.example`, MySQL schema and setup instructions; never commit credentials | M2, M3 | Provisioning flow verified; created 3 active users with bcrypt hashes and locally stored DB credentials in ignored `.env.local` | done |
| M6 | Validate target and prepare cutover review | No project validation commands | Run clean install, tests, lint, type-check, build, server and browser checks; retain source until review | M1-M5 | `npm ci`, 5 tests, lint, type-check and production build passed; all 3 account sign-ins and role-specific dashboard navigation passed manually | partial |
| M7 | Cut over normal launch and remove obsolete source only after approval | Static-file entry has no scripts or CI consumers | Keep source during review; obtain explicit approval before removing it or treating migration as complete | M6 and explicit review approval | Blocked by DB-backed login evidence, unavailable runtime-validation tool, minimum-runtime check and cutover approval | blocked |

## Contract changes

| Contract | Source value | Target value | Why required | Alternatives considered | Validation evidence | Approval status |
|---|---|---|---|---|---|---|
| Application framework and launch | Static files opened directly; no named commands | Next.js App Router; npm scripts | Explicit Next.js request | Keep static app | Build and route checks pending | approved change |
| Authentication and account store | None | Auth.js Credentials + MySQL | Explicit request for real email/password login and phpMyAdmin-backed roles | Demo-only; external identity provider | MySQL connection/schema and login checks pending; user has not supplied DB connection settings | approved change |
| Roles and access | None | Admin full; Manager operations/history; Resepsionis room/guest/check-in/out/cashier | User approved preset access policy | Same access; custom matrix | Role enforcement checks pending | approved change |
| Minimum Node runtime | Undeclared | >=20.9 | Required by current Next.js installation guidance | No Node requirement with static page | Host has v24.19.0; testing at 20.9 not yet done | unapproved |
| Operational data | `localStorage` key `mr-kasir` | Preserve browser storage in this migration | Data migration was not requested | Move room/transaction state to MySQL | Behavior comparison pending | preserved |

## Validation limitation

The session did not expose the required `typescript_validate_runtime` tool despite tool discovery attempts. The source reference was captured through the browser before migration edits; manual target checks are recorded, but no skill-owned persisted validation result can be produced. This limitation blocks the formal migration completion/cutover gate.

