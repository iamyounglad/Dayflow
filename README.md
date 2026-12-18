# DAYFLOW v2 — React rebuild

A modular, typed, mobile-first personal workspace inspired by Notion, ClickUp, and HoneyBook, with finance and offline-first storage.

## Stack
React 19 + TypeScript · Vite · Supabase Auth/Postgres/RLS · IndexedDB · PWA/Workbox · GitHub Actions/Pages.

## Auth
Existing account sign-in only; public account creation is disabled. Password recovery available. Supabase manages sessions; never store passwords locally.

## Local development
Use Node.js 20+. Copy `.env.example` to `.env.local`, set the Supabase publishable key, run `npm install` and `npm run dev`. Run `npm run typecheck` and `npm run build` before deployment.

## Migration safety
This work is on `react-rebuild`. Production `main` and existing Supabase tables are untouched until the new app is reviewed and migration-tested. Initial shell includes auth UI, workspace module navigation, and IndexedDB task CRUD. The next milestone is feature modules and a secure conflict-aware sync layer; cloud writes are not yet enabled in this scaffold.
