# Project structure

```
src/
  app/          # Next.js pages and API routes
  server/       # Business logic (called by API routes, never from pages directly)
prisma/         # Prisma schema and migrations
docs/           # Plan, decisions, AI log, designs
.kiro/
  specs/        # Feature specs
  steering/     # Always-included Kiro context
```
