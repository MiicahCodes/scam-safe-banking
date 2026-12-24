# Project foundation

> Written after the scaffold was built, to record what was set up and why.

## What this covers

The foundation establishes the development environment and deployment pipeline with no product features. Everything needed to run locally with one command and deploy to Vercel is in place.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16, App Router, TypeScript |
| UI | Mantine 9 |
| ORM | Prisma 6 |
| Database | Postgres 16 (Docker locally, Neon in production) |
| Test runner | Vitest + Testing Library |
| Hosting | Vercel (app) + Neon (database) |

## Local setup

```bash
cp .env.example .env
docker compose up -d
npm install      # runs prisma generate via postinstall
npm run dev      # http://localhost:3000
```

## What was built

- `docker-compose.yml` — runs Postgres 16 locally
- `prisma/schema.prisma` — datasource and a placeholder `HealthCheck` model (required for client generation; to be replaced by real models)
- `src/server/db.ts` — Prisma singleton, safe for Next.js hot reload
- `src/server/health.ts` — `checkHealth()` function; called by both the API route and the health page directly
- `GET /api/health` — returns `{ status, database }`, 200 or 503
- `/health` — server component that calls `checkHealth()` and renders the result with a Mantine badge
- `src/app/layout.tsx` — Mantine provider, `ColorSchemeScript`, notifications
- `src/app/theme.ts` — base theme
- `.env.example` — documents `DATABASE_URL`
- `vitest.config.mts` — Vitest with jsdom and `@` path alias

## Decisions

- **Prisma 6** over 7/8: Prisma 7 and 8 moved datasource URL config to `prisma.config.ts`, breaking the conventional `schema.prisma` + `DATABASE_URL` pattern. Prisma 6 is the latest version that retains this setup. See `docs/decisions.md`.
- **Health logic in `src/server/`**: the page calls `checkHealth()` directly rather than fetching its own API route, which breaks on Vercel (no loopback at build/render time).
- **`postinstall` runs `prisma generate`**: ensures the client is always generated after `npm install`, including on Vercel's build environment.

## Acceptance criteria

- [ ] `docker compose up -d && npm run dev` starts the app at `http://localhost:3000`
- [ ] `GET /api/health` returns `{ status: "ok", database: "connected" }` when Postgres is running
- [ ] `/health` page renders the database status badge
- [ ] `npm test` passes
- [ ] `npm run build` succeeds
