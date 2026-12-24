# Project foundation — tasks

> Written after the scaffold was built. All tasks are complete.

- [x] PF-T1: Scaffold Next.js 16 app with TypeScript, App Router, and `src/` directory
- [x] PF-T2: Install and configure Mantine 9 with theme, `ColorSchemeScript`, and Notifications
- [x] PF-T3: Install Prisma 6, write `prisma/schema.prisma` with Postgres datasource and placeholder model
- [x] PF-T4: Add `src/server/db.ts` Prisma singleton (safe for Next.js hot reload)
- [x] PF-T5: Add `src/server/env.ts` for validated environment variables
- [x] PF-T6: Add `src/server/health.ts` with `checkHealth()` function
- [x] PF-T7: Add `GET /api/health` route — returns `{ status, database }` with 200 or 503
- [x] PF-T8: Add `/health` page — renders database status badge, DB call behind `<Suspense>` with `io()`
- [x] PF-T9: Add `docker-compose.yml` running Postgres 16
- [x] PF-T10: Add `.env.example` documenting `DATABASE_URL`
- [x] PF-T11: Add `postinstall: prisma generate` to `package.json`
- [x] PF-T12: Configure Vitest with jsdom, `@` alias, and Testing Library setup
- [x] PF-T13: Write tests for health route and `checkHealth()` (PF-02, PF-03)
- [x] PF-T14: Confirm `npm run build`, `npm run lint`, and `npm test` all pass
