# Project foundation — design

> Written after the scaffold was built, to record what was set up and why.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16, App Router, TypeScript |
| UI | Mantine 9 |
| ORM | Prisma 6 (pinned to 6.19.3) |
| Database | Postgres 16 (Docker locally, Neon in production) |
| Test runner | Vitest + Testing Library |
| Hosting | Vercel (app) + Neon (database) |

## Key decisions

- **Prisma 6** over 7/8: Prisma 7 and 8 moved datasource URL config to `prisma.config.ts`, breaking the conventional `schema.prisma` + `DATABASE_URL` pattern. Prisma 6 is the latest version that retains this setup. See `docs/decisions.md`.
- **Health logic in `src/server/health.ts`**: the page and API route both call `checkHealth()` directly. Fetching the app's own API route at render time breaks on Vercel (no loopback).
- **`postinstall` runs `prisma generate`**: ensures the Prisma client is generated after `npm install`, including on Vercel's build environment.
- **`connection()` in the health component**: opts the streamed DB call out of static prerendering so it only runs on request, not at build time.

## Structure

```
src/
  app/
    api/health/route.ts   # GET /api/health — calls checkHealth(), returns JSON
    health/page.tsx       # /health page — calls checkHealth() via Suspense
    layout.tsx            # Mantine provider, ColorSchemeScript, Notifications
    theme.ts              # Base Mantine theme
  server/
    db.ts                 # Prisma singleton
    env.ts                # Validated environment variables
    health.ts             # checkHealth() — the only place that queries the DB for health
prisma/
  schema.prisma           # Datasource + HealthCheck placeholder model
docker-compose.yml        # Postgres 16 for local development
.env.example              # Documents DATABASE_URL
```

## Local setup

```bash
cp .env.example .env
docker compose up -d
npm install      # runs prisma generate via postinstall
npm run dev      # http://localhost:3000
```
