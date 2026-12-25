# Architecture

## Overview

```mermaid
graph TD
    Browser["Browser"]

    subgraph Next["Next.js (single app)"]
        Pages["Pages & server components\n/app/..."]
        Routes["API routes\n/app/api/..."]
    end

    subgraph Server["src/server/ (business logic)"]
        PauseRule["pauseRule.ts\n(pure function)"]
        Payments["payments.ts"]
        MessageCheck["messageCheck.ts"]
        Env["env.ts (validated env vars)"]
    end

    subgraph Data["Data layer"]
        Prisma["Prisma ORM"]
        Postgres["Postgres\n(Docker locally / Neon in prod)"]
    end

    subgraph External["External APIs (via cache)"]
        SafeBrowsing["Google Safe Browsing"]
        FCC["FCC consumer complaints data"]
    end

    Browser -->|"renders"| Pages
    Browser -->|"fetch"| Routes
    Pages -->|"calls"| Server
    Routes -->|"calls"| Server
    Server --> Prisma
    Prisma --> Postgres
    MessageCheck -->|"cached in ApiCache"| SafeBrowsing
    MessageCheck -->|"cached in ApiCache"| FCC
```

## Rules

**Pages and API routes are thin.** They handle HTTP concerns (parse request, return response) and UI rendering. All business logic lives in `src/server/`.

**Input is validated at the edge.** API routes validate and type-check incoming data before passing it to `src/server/`. Pages validate props before rendering. Nothing in `src/server/` trusts raw input.

**The pause rule is a pure function.** `pauseRule.ts` takes a payment request and returns a decision with no side effects and no database calls. This makes it trivial to unit-test every branch of the rule without a database or HTTP context.

**External APIs are always behind a cache.** `messageCheck.ts` checks `ApiCache` before calling Safe Browsing or the FCC complaints data (numbers are looked up there, unverified). If the external API is unavailable, it returns the cached result or reports "could not check" — it never throws an error that fails the user's request.

**Environment variables are validated once.** `env.ts` reads and validates all required env vars at startup. Everything else imports from `env.ts` — nothing reads `process.env` directly.
