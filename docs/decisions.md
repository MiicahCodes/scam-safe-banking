# Decisions

**Date:** 2026-12-23
**Decision:** Use a shell `command` action (no agent) for the prompt-logging hook.
**Reason:** Runs without spending credits; exits 0 with no stdout so it never injects context or blocks a prompt.
**Alternatives:** Agent action — would work but costs credits and could add unwanted context.

---

**Date:** 2026-12-23
**Decision:** Use an `agent` action for the outcome-logging hook.
**Reason:** Structured log-writing requires reading the existing file and composing text across sections, which a shell one-liner can't do reliably.
**Alternatives:** Shell command — feasible for simple appends but not for finding the latest section and inserting structured content.

---

**Date:** 2026-12-23
**Decision:** Store the two hooks in separate files.
**Reason:** One concern per file makes each hook easier to read, edit, or disable independently.
**Alternatives:** Single combined hook file — slightly less ceremony but couples unrelated behaviours.

---

**Date:** 2026-12-23
**Decision:** Use Next.js (API routes) + Prisma + Postgres + Mantine + TypeScript, deployed on Vercel (web) and Neon (database).
**Reason:** Single repo and single deploy keeps local setup to one command (`docker compose up && npm run dev`) and eliminates cross-service auth and CORS. API routes keep secrets server-side. Neon gives consistent Postgres across local and production. Mantine minimises UI wiring within the build constraint.
**Alternatives:** Next.js + NestJS as a separate API — better structure at scale but adds setup time and a second hosting target, dropped for now. SQLite — simpler locally but needs swapping for serverless hosting. Tailwind/shadcn — more control but slower to assemble.

---

**Date:** 2026-12-23
**Decision:** Store all monetary values as integer cents.
**Reason:** Avoids floating-point rounding errors in financial calculations.
**Alternatives:** Decimal/float — simpler to read but risks rounding errors at the display and calculation layer.

---

**Date:** 2026-12-23
**Decision:** Business logic lives in `src/server/` only; route handlers and pages are thin.
**Reason:** Keeps logic testable in isolation and prevents it from leaking into HTTP or rendering concerns.
**Alternatives:** Logic inline in route handlers — common but harder to test and reuse.

---

**Date:** 2026-12-23
**Decision:** Cache external API results in the database; serve the cached value when the API is unavailable.
**Reason:** Prevents user-facing failures caused by upstream outages; reduces redundant API calls.
**Alternatives:** No cache, fail on outage — simpler but poor user experience and potentially costly in API calls.

---

**Date:** 2026-12-23
**Decision:** ~~Use Prisma 5 instead of Prisma 8.~~ *(Superseded by Prisma 6 decision below.)*
**Reason:** Node 26 breaks the Prisma 8 CLI; Prisma 5 is stable and fully compatible with the stack.
**Alternatives:** Prisma 8 — latest but non-functional on the current Node version.

---

**Date:** 2026-12-23
**Decision:** Use Prisma 6 (pinned to 6.19.3) instead of Prisma 7 or 8.
**Reason:** Prisma 7 and 8 moved datasource URL configuration from `schema.prisma` to a new `prisma.config.ts` file and replaced `@prisma/client` with new adapter packages. This is a large architectural shift that would require rewriting the client setup and migration workflow. Prisma 6 is the latest version that keeps the conventional `schema.prisma` + `DATABASE_URL` pattern and generates a standard `@prisma/client`.
**Alternatives:** Prisma 7/8 — cleaner long-term but too disruptive to adopt mid-build; worth revisiting when the migration guide is stable.

---

**Date:** 2026-12-23
**Decision:** Use Vitest as the test runner.
**Reason:** Integrates natively with the Vite/React ecosystem; no separate Jest config or Babel transform needed.
**Alternatives:** Jest — more widely used but requires additional transform setup for TypeScript and ESM.

---
