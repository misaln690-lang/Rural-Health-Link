# Rural Health Centre Smart Operations Platform

A real-time operational dashboard for PHC/CHC staff to manage medicine inventory, patient footfall, bed occupancy, staff attendance, and intelligent alerts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/rural-health run dev` — run the frontend (proxied at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, Recharts, Shadcn UI, Wouter router, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle schema (medicines, patients, beds, staff, attendance, alerts)
- `artifacts/api-server/src/routes/` — Express route handlers (dashboard, medicines, patients, beds, staff, alerts)
- `artifacts/rural-health/src/pages/` — React pages (Dashboard, Medicines, Patients, Beds, Staff, Attendance, Alerts)
- `artifacts/rural-health/src/components/` — shared UI components and layout

## Architecture decisions

- OpenAPI-first: all endpoints defined in `openapi.yaml`, then Orval generates typed React Query hooks and Zod schemas
- Medicine transaction route validates stock sufficiency before issuing (rejects with 422 if quantity > current stock)
- Attendance table uses integer FK to staff.id for referential integrity
- Dashboard summary endpoint computes all KPIs in a single Promise.all for efficiency
- Footfall stats endpoint filters by the selected time window (hour/day/week), not all-time

## Product

- **Dashboard**: Live KPI cards (patients today, bed occupancy, staff on duty, active alerts), 7-day patient trend chart, top consumed medicines
- **Medicines**: Inventory table with stock level indicators, add/edit medicine, transaction log per medicine, low-stock filter
- **Patients**: Check-in form, live patient register with OPD/IPD and status filters, footfall stats
- **Beds**: Color-coded ward grid (available/occupied/reserved/maintenance), occupancy summary by ward
- **Staff**: Roster with role badges, duty status, shift management, add staff form
- **Attendance**: Daily check-in/check-out logging, staff attendance history
- **Alerts**: Grouped by severity (critical/warning/info), dismiss action, type filter

## User preferences

_Populate as needed._

## Gotchas

- After any `openapi.yaml` change, run codegen before using updated types
- After any `lib/db/src/schema/` change, run `pnpm run typecheck:libs` then `pnpm --filter @workspace/db run push`
- API server must be restarted after route or schema changes (the dev script rebuilds before start)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
