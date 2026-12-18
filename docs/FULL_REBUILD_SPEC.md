# DAYFLOW Full Rebuild — Product and Release Contract

## Goal
Rebuild DAYFLOW as one complete mobile-first, installable personal productivity and photography-business workspace. Implement the full agreed scope in one coordinated product build, not as disconnected demo modules. AppDeploy is the initial build/deploy path if access is restored; GitHub is source control and CI; Supabase is auth and private persistent data; Netlify is the independent release host.

## Required modules
- Account lifecycle: create account, sign in/out, email verification, password reset, session persistence, visible errors, protected user data, no fake auth.
- Dashboard: daily overview, priorities, due/overdue tasks, project status, bookings, finance summary, quick actions.
- Planner: tasks, subtasks/checklist, due dates, categories, priority, reminders, recurring routines/habits, calendar views, completion and overdue handling.
- Workspace: projects, notes, quick capture, searchable personal information, local-first/offline access.
- Photography business: clients, contacts, packages, bookings, status, notes, price/payment tracking and follow-up.
- Money Guard: income/expenses, categories, budgets, balances, business profit, savings goals and recommendations; optional bank linking only through a vetted authorized provider, never by collecting bank passwords/PINs.
- DAYFLOW AI: natural-language planning, task/project summaries, overdue-work review, spending summaries and savings suggestions. Must report unavailable AI honestly and handle failure/retry; no fabricated intelligence.
- Settings/profile: user preferences, privacy, export/backup and account controls.
- Offline-first: app shell and locally stored changes work without connectivity; clear sync state and safe reconnection/conflict behavior.
- Mobile PWA installability, responsive layout, accessible controls and helpful empty/loading/error states.

## Architecture
- React + TypeScript + Vite mobile-first PWA.
- Supabase Auth; Postgres with RLS enforcing auth.uid() ownership for every private row.
- Local persistence/offline queue with clear sync semantics.
- GitHub main branch, CI validation/build, preview and release workflow.
- AppDeploy initial deployment when available; independent Netlify hosting for production cutover.
- Never expose service-role keys, AI keys or other secrets in frontend source.

## Release acceptance checklist
1. Fresh user can sign up, verify, sign in, recover password and sign out; existing user can sign in on a separate device.
2. Two test accounts cannot read, modify or delete each other's records; RLS verified.
3. All modules create, read, update and delete real persistent records as applicable.
4. Task due dates/status, project links, client bookings, income/expense math and savings calculations tested.
5. Dashboard reflects stored records and meaningful empty states.
6. AI supported actions produce grounded output; unavailable/error paths visible and retryable.
7. Offline reload and local edits verified; queued writes sync safely without silent data loss.
8. Mobile install, navigation, forms, keyboard, refresh and session restoration tested.
9. Backup/export and restore tested.
10. CI/build succeeds; final independent-host deployment checked on live URL before calling ready.

## Existing infrastructure
- GitHub: https://github.com/iamyounglad/Dayflow
- Supabase DAYFLOW project: ldpzftapeyblvrxpmzgu (Asia Pacific Mumbai region, healthy)
- Current GitHub Pages PWA remains available during rebuild; do not claim it is replaced until the new build passes release checks.
- AppDeploy free deployment window is expired; do not claim a deploy succeeded until account access permits it.
