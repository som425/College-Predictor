---
name: College Predictor Auth & DB Setup
description: Auth system, DB schema, admin dashboard, and CSV handling for the AI College Predictor project.
---

## Auth
- Session-based using `express-session`. SESSION_SECRET env var (already provisioned).
- Hardcoded admin email: `somthakur043@gmail.com` — any password accepted.
- Routes: POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me.
- Frontend: `AuthContext.tsx` wraps app; `ProtectedAdmin` component redirects non-admins to /login.
- Admin link in Navbar is only shown when `user.isAdmin === true`.

**Why:** No users table needed — single admin, email-only check, stateless session.

## Database
- `college_records` table in PostgreSQL (Drizzle). Schema in `lib/db/src/schema/collegeRecords.ts`.
- Fields: id, instituteName, instituteType, fw, branch, openingRank, closingRank, allottedCategory, eligibleCategory, domicile, totalAllotted, roundType, sourceFile, createdAt.
- `roundType` values: first_round | upgrade_round | second_round.

## Seed behavior
- `seedFromCsv()` in `artifacts/api-server/src/lib/seedCsv.ts` checks each round's count in DB on startup.
- Only inserts if count === 0 (idempotent). Reads from `attached_assets/*.csv` relative to workspace root.

## CSV upload (additive)
- POST /api/csv/upload?round=<round> — INSERTs new rows, never deletes existing data.
- Batched in groups of 500 rows to avoid large DB writes.

## Admin routes (all require session.isAdmin)
- GET /api/admin/analytics — analytics cards data (totals per round, top branches/institutes)
- GET /api/admin/records — paginated with search/filter
- DELETE /api/admin/records/:id — delete single record
- DELETE /api/admin/records/round/:roundType — delete all for a round
