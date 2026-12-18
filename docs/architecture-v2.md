DAYFLOW v2 architecture and staged migration

Client: React + TypeScript + Vite; modular feature screens, shared design system, responsive mobile-first PWA.

Local-first: IndexedDB stores offline records. Write locally first, then queue sync. Sync must be authenticated, retryable, per-user, and conflict-aware. Service worker caches only app shell/assets, never authenticated Supabase responses.

Cloud: Supabase Auth sessions, PostgreSQL normalized module records, and Row Level Security. Every exposed table requires auth.uid() = user_id. Frontend only uses publishable key; service_role must never ship in browser code.

Modules: personal workspace, planner/tasks/calendar, projects/goals, photography CRM/clients/bookings, packages, finance/income/expenses/budget/profit/savings, notes, reports/settings.

Auth: existing-user sign-in only; no registration UI/API path in DAYFLOW. Password recovery remains. Disable signups in Supabase Auth settings only after confirming the project is dedicated to DAYFLOW and other apps don't rely on signup.

Migration plan: keep main production untouched; review and apply schema migration; implement per-module IndexedDB repositories and CRUD; add safe cloud sync; migrate legacy dayflow_data with backup/reversible mapping; test auth, CRUD, offline/reconnect, conflict, account switching, PWA and mobile; preview and user acceptance; promote after sign-off.