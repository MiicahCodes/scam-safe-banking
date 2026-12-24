# Tech stack

## Overview

Single Next.js application with server-side API routes, a Postgres database via Prisma, and Mantine for UI. TypeScript throughout.

## Stack

| Layer | Technology | Notes |
|---|---|---|
| Web + API | Next.js (App Router) | API routes handle server-side logic and keep API keys off the browser |
| Language | TypeScript | Used across the entire codebase |
| Database ORM | Prisma | Schema-first, type-safe queries |
| Database | Postgres | Docker locally, Neon (serverless Postgres) in production |
| UI | Mantine | Full component library — forms, modals, notifications included |
| Hosting | Vercel | Git-push deploys, preview URLs |
| Database hosting | Neon | Serverless Postgres, free tier, works with Vercel |

## Local development

One command starts the database:

```bash
docker compose up -d
```

Then start the app:

```bash
npm run dev
```

The app runs at `http://localhost:3000`.

Environment variables go in `.env`, which mirrors `.env.example`. Never commit `.env`.

## Production

Vercel deploys the Next.js app from `main`. Environment variables are set in the Vercel dashboard. The database connection string points at Neon instead of the local Docker container.

## Conventions

**Money:** store all monetary values as integer cents. Never store floats for money.

**Business logic:** live in `src/server/`. Pages and API route files handle HTTP concerns only — they call into `src/server/` and return the result. No business rules in `pages/`, `app/`, or route handlers.

**External API results:** cache in the database after the first successful call. If the external API is down, return the cached value. Never fail a user request solely because an upstream API is unavailable.

## Deferred

NestJS as a separate API service was considered and set aside. If the API grows complex enough to warrant its own service, it can be extracted without changing the database or frontend.
