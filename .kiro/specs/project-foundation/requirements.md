# Project foundation — requirements

> Written after the scaffold was built, to record what was set up and why.

The foundation establishes the development environment and deployment pipeline with no product features. Everything needed to run locally with one command and deploy to Vercel is in place.

## Requirements

| ID | Requirement |
|---|---|
| PF-01 | Running `docker compose up -d && npm run dev` starts the app at `http://localhost:3000` |
| PF-02 | `GET /api/health` returns `{ status: "ok", database: "connected" }` when Postgres is running |
| PF-03 | `GET /api/health` returns `{ status: "error", database: "unreachable" }` with status 503 when the database is unreachable |
| PF-04 | `/health` renders the database status as a colour-coded badge |
| PF-05 | `npm test` passes cleanly |
| PF-06 | `npm run build` succeeds without errors |
| PF-07 | `npm install` generates the Prisma client automatically via postinstall |
| PF-08 | Environment variables are documented in `.env.example` |
