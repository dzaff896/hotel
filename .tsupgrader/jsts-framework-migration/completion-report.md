# Migration incomplete

## Summary

Next.js 16.5.1, the App Router login page, MySQL account/role schema, Auth.js Credentials authentication, and a role-aware protected dashboard route are implemented. The original dashboard remains available to authenticated users and continues using its existing browser-local operational storage.

## Evidence collected

| Gate | Result | Evidence |
|---|---|---|
| Dependency installation | Pass | `npm ci` completed; npm reported 0 vulnerabilities |
| Unit tests | Pass | 2 test files, 5 tests passed |
| Lint | Pass | `npm run lint` |
| TypeScript | Pass | `npx tsc --noEmit` |
| Production build | Pass | `npm run build`; Next.js 16.5.1 generated the App Router routes |
| Production server and login page | Pass | `npm run start`; `/` redirected to `/login` and login route returned HTTP 200 |
| Auth.js anonymous session | Pass | `/api/auth/session` returned HTTP 200 with `null` session |
| Unauthenticated dashboard/static-style access | Pass | Browser checks redirected `/hotel/dashboard` and `/hotel/style.css` to `/login` |
| Role-specific authenticated flows | Pass for dashboard access | Provisioned local MySQL database and all three staff accounts; browser login/logout passed; each role's task list and permitted tabs verified; Manager can see history but no reset action; Admin settings and reset are available |
| Source versus target persisted runtime validation | Blocked | `typescript_validate_runtime` was not available via session tool discovery; `.tsupgrader/runtime-validation/eval-plan.json` was authored, but no tool-owned result exists |
| Minimum Node.js 20.9 validation | Blocked | Available host is Node.js 24.19.0 |
| Cutover approval | Pending | The user has not reviewed and approved final cutover |

## Remaining work before completion

1. Replay the eval plan using the runtime-validation tool when available and validate the declared minimum Node runtime.
2. Present the running Next.js preview and obtain explicit cutover approval before removing the source implementation or claiming migration completion.

## Role-access boundary

The legacy room, guest, and transaction operations still persist in browser `localStorage`. The role policy hides and blocks disallowed dashboard tabs/actions for the authenticated session, but local browser storage is not a server-side data authorization boundary. Moving operational records and mutations behind role-checked MySQL routes is outside the completed UI/access-policy work and is required before treating those records as centrally protected.

## Contract changes

| Contract | Final value | Evidence | Approval status |
|---|---|---|---|
| Framework / launch | Next.js App Router, npm scripts | Build and browser route checks passed | approved change |
| Authentication / persistence | Auth.js Credentials; MySQL user and role tables | Local MySQL app connection and account login validated for all 3 users | approved change |
| Role access | Admin / Manager / Resepsionis preset | Browser-verified navigation visibility for each role | approved change |
| Runtime floor | Node.js >=20.9 | Next.js official requirement; only Node 24.19.0 available | unapproved |
| Hotel operational data | Existing `localStorage` key `mr-kasir` preserved | Legacy dashboard remains in the protected Next route | preserved |

