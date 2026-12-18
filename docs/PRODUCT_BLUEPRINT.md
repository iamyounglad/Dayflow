# DAYFLOW Product Blueprint — ClickUp + Notion principles

## Product vision
DAYFLOW is a personal-and-small-business workspace combining daily planning, school, photography operations, money management, notes, reminders, and lightweight tools. It should feel like a cohesive SaaS product—not a collection of unrelated dashboard cards.

## Product principles
- Auth-first for cloud accounts: public marketing/entry page, sign up, sign in, email verification, password recovery, then private workspace.
- New users get a guided setup: name, workspace name, primary use (personal, student, photography business), optional starter templates.
- No forced account for local/offline demo or guest use; clearly explain guest data is device-only and offer account creation to sync.
- Responsive, phone-first but desktop-capable; accessible controls, clear focus states, readable typography, consistent spacing and color tokens.
- Persistent app shell: sidebar/navigation, global create action, search, notifications, profile/workspace menu, contextual page header.
- Every feature uses consistent create/edit/delete, empty states, loading states, success/error feedback, filters and search.
- No fabricated stats: show useful onboarding/empty states until user adds records.

## Navigation and information architecture
- Home / Today: agenda, overdue tasks, upcoming bookings, quick capture, recent activity.
- Planner: tasks, calendar, priorities, statuses, recurring reminders.
- Photography: clients, bookings, packages, shoot schedule, deliverables, payments.
- Money: income, expenses, categories, monthly summaries, budgets, savings goals.
- Notes: searchable notes, folders/tags, pinned notes.
- Tools: calculator, checklist, quick capture and utilities.
- Inbox / Notifications: reminders, activity and sync status.
- Workspace settings: profile, preferences, data export, account, security and sync.

## ClickUp-inspired structures
Workspace → Areas (Personal, School, Photography, Money) → Lists/Collections → Records.
Tasks have title, description, status, priority, due date, tags, creator, workspace and timestamps.
Provide List, Board and Calendar views where they are useful; don't duplicate underlying data per view.

## Notion-inspired structures
- Flexible notes and pages with simple rich content.
- Structured collections (clients, bookings, transactions, tasks) with saved views.
- Relations: booking ↔ client/package; transaction ↔ category; task ↔ area/project.
- Templates and quick-create actions.
- Keep the first release opinionated and simple; allow customization gradually.

## Core user journeys
### New account
Landing → Sign up (email/password or supported OAuth) → verify email → profile/workspace setup → choose starter areas/template → private Today dashboard → create first task/booking/note.
### Returning user
Landing → Sign in → session restore → fetch only their workspace data → Today dashboard.
### Guest/offline
Start locally → explain device-only storage → use core tools → account can be linked later with merge preview.
### Create record
Global + → select record type → short form → validation → save → optimistic UI update → sync status indicator → undo where safe.
### Sync
Local persistence first → queue mutation → authenticated cloud write with revision → handle conflicts visibly → retry after reconnect → never expose another user's records.

## Data model (initial relational schema)
- profiles(id auth.users PK, display_name, avatar_url, created_at, updated_at)
- workspaces(id, owner_id, name, timezone, created_at, updated_at)
- workspace_members(workspace_id, user_id, role, created_at)
- areas(id, workspace_id, name, icon, sort_order)
- tasks(id, workspace_id, area_id, title, description, status, priority, due_at, completed_at, created_by, updated_at, deleted_at)
- clients(id, workspace_id, name, email, phone, notes, created_at, updated_at, deleted_at)
- packages(id, workspace_id, name, price_minor, currency, description, active, updated_at)
- bookings(id, workspace_id, client_id, package_id, title, shoot_at, status, price_minor, currency, notes, updated_at, deleted_at)
- transactions(id, workspace_id, kind, category, amount_minor, currency, description, occurred_at, linked_booking_id, updated_at, deleted_at)
- savings_goals(id, workspace_id, name, target_minor, current_minor, due_at, updated_at)
- notes(id, workspace_id, title, body_json, tags, pinned, updated_at, deleted_at)
- reminders(id, workspace_id, record_type, record_id, remind_at, state, updated_at)
- sync_state(workspace_id, revision, updated_at) or revision tracking per workspace.

Use integer minor currency units (kobo) to avoid floating point money errors. Add indexes on workspace_id, dates, status and foreign keys. Use RLS for every user-owned table, checking membership/ownership. Never expose service-role keys in frontend.

## Backend and frontend architecture
- Frontend: React + TypeScript, responsive design system, route-based pages, reusable forms and table/board/calendar components.
- Backend: Supabase Auth + PostgreSQL + RLS + Storage; RPC or server-side functions for atomic revision writes and complex transactions.
- Local/offline: IndexedDB repository, durable outbox, stable IDs, mutation timestamps, retry/backoff, tombstones, conflict screen and export/restore.
- Keep local-only and cloud-authenticated modes explicit; do not silently mix accounts.
- PWA service worker caches static assets only; never cache authenticated API responses.
- Observability: non-sensitive error reporting, deployment checks, database advisor checks, and documented manual end-to-end tests.

## Security and reliability
- Verify email, password reset, secure session handling and sign-out.
- RLS tested with two distinct accounts; user A must never read/write user B's rows.
- Validate all inputs on client and server; protect against duplicate submissions.
- No secrets in GitHub Pages frontend.
- Backups/export, safe delete, sync conflict visibility, offline indicator and recovery.
- Accessibility: keyboard navigation, labels, contrast, touch target sizing, reduced-motion support.

## Delivery phases
1. Product audit, requirements and route/data inventory.
2. Auth-first shell, signup/signin/verification/reset, onboarding and workspace creation.
3. Design system and responsive navigation/dashboard.
4. Rebuild feature pages with real relational data and consistent CRUD.
5. Offline repository and safe cloud sync.
6. Permissions, two-user security tests, mobile UX and regression tests.
7. Release checklist and honest feature/status page.

## Acceptance criteria
- New visitor sees an intentional public/auth entry experience—not private dashboard stats.
- Signup/signin/password reset work against Supabase, with visible errors and verified session state.
- Private workspace loads only after auth; account sign-out returns to entry screen.
- All core records persist across reloads and are isolated per user.
- Phone navigation and forms are usable at 360px width.
- Offline changes remain available and sync without silent data loss.
- Automated build succeeds; core auth, CRUD, RLS, offline and sync flows are tested before claiming production-ready.
