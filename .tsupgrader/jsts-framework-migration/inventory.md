# Framework Migration Inventory

## Scope and baseline

- Workspace/package directory: `C:\laragon\www\Hotel` (standalone project; not a git repository).
- Source: hand-authored static HTML, CSS, and inline browser JavaScript in `index.html` and `style.css`.
- Target: Next.js App Router with TypeScript.
- Requested additions: real email/password login backed by MySQL/phpMyAdmin and three database roles.
- Node available at inventory time: `v24.19.0`; npm: `11.17.0`.
- Source has no `package.json`, lockfile, test runner, build scripts, server, authentication, or account database.

## Source units and behavior

| Unit | Count | Evidence / behavior |
|---|---:|---|
| Static entry documents | 1 | `index.html`; header, search, hotel home, dialogs, and inline application logic |
| Stylesheets | 1 | `style.css`; responsive hotel dashboard with blue/white/yellow palette |
| Browser tabs | 5 | Kamar, Tamu Menginap, Kasir Cepat, Riwayat, Pengaturan |
| Initial rooms | 12 | 4 Standard, 4 Deluxe, 2 Suite, 2 Villa; initialized in `index.html` |
| Authentication providers | 0 | No login or account flow exists |
| Persistence | 1 client store | `localStorage` key `mr-kasir`; room state, transactions, QRIS and bank settings |

The source page was opened directly in the integrated browser before target code changes. Its dashboard rendered with 12 rooms; room-type filtering returned the expected four Deluxe rooms, list mode displayed all rooms, and selecting a vacant room opened the check-in form. This is a manual source reference, not a persisted runtime-validation-tool baseline.

## Integrations and commands

- No framework, package manager manifest, CI, deployment configuration, or server integration exists.
- Source launch is opening `index.html` directly; no stable `dev`, `build`, `test`, or `start` command exists.
- Next.js official installation guidance: https://nextjs.org/docs/app/getting-started/installation (App Router; current documented minimum Node.js 20.9).
- Auth.js Credentials guidance: https://authjs.dev/getting-started/authentication/credentials (credential verification must be implemented by the application).
- The `typescript_validate_runtime` tool was not returned by tool discovery in this session. Persisted source/target eval-plan runs are therefore unavailable; manual browser checks and package commands will be recorded separately and this limitation will remain explicit.

## Contract changes

| Contract | Source value | Target value | Why required | Alternatives considered | Validation evidence | Approval status |
|---|---|---|---|---|---|---|
| Application framework and launch | Static files opened directly | Next.js App Router; `npm run dev/build/start` | User explicitly requested Next.js | Keep static app; selected framework migration | Target build and browser route checks pending | approved change |
| Authentication and account store | None | Email/password, hashed password, MySQL | User requested real login and phpMyAdmin/MySQL storage | Demo-only; hosted identity provider | Login and database integration checks pending; credentials/DB not supplied | approved change |
| Roles and access | None | Admin, Manager, Resepsionis; role attached to DB account | User requested three roles; user accepted the suggested least-privilege preset | Same access for all; custom policy | Route/UI checks pending | approved change |
| Runtime floor | No declared Node floor | Node.js >=20.9 per current Next.js requirements | Required by target framework | Static-only runtime; rejected by requested framework change | Current host Node is v24.19.0; minimum-runtime execution not available yet | unapproved |
| Hotel operational data | Browser `localStorage` (`mr-kasir`) | Preserve current local browser persistence during this scope | No request to migrate room/transaction data into MySQL | Move all operational data to database; out of scope | Source key and behavior inventoried; target parity pending | preserved |

