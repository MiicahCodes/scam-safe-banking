# Project structure

```
src/
  app/          # Next.js pages and API routes
  server/       # Business logic — called by both API routes and server components/pages directly
                # env.ts   validated environment variables (import instead of process.env)
                # db.ts    Prisma singleton
prisma/         # Prisma schema and migrations
docs/           # Plan, decisions, AI log, designs
.kiro/
  specs/        # Feature specs
  steering/     # Always-included Kiro context
```
