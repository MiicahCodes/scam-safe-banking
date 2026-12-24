# Code quality

## TypeScript

Use strict TypeScript throughout. No `any`. If a type is genuinely unknown, use `unknown` and narrow it. No `@ts-ignore` or `@ts-expect-error` without a comment explaining why.

## Naming conventions

Follow the standard conventions for this stack:

| Thing | Convention | Example |
|---|---|---|
| React components | PascalCase | `RiskBadge`, `TransferForm` |
| Component files | PascalCase | `RiskBadge.tsx` |
| Server modules, utilities | camelCase | `riskScore.ts`, `formatCurrency.ts` |
| Exported functions and variables | camelCase | `getRiskScore`, `holdTransfer` |
| Types and interfaces | PascalCase | `TransferRequest`, `HealthStatus` |
| Constants | SCREAMING_SNAKE_CASE | `MAX_TRANSFER_AMOUNT` |
| Next.js route segments | kebab-case | `safe-send/`, `check-message/` |
| Database models (Prisma) | PascalCase singular | `Transaction`, `RiskScore` |
| Database columns | camelCase in schema | `createdAt`, `riskScore` |

## Functions

Keep functions small and single-purpose. Name them after what they return or do: `getRiskScore`, `holdTransfer`, `formatCurrency`. If a function needs a comment to explain what it does, rename it instead.

## Shared logic

Put shared logic in `src/server/`. Do not duplicate business logic across route handlers, pages, or components. If the same logic appears twice, extract it.

## Comments

Comments explain **why**, not what. The code says what; the comment says why it has to be this way, what constraint drove the decision, or what subtle behaviour to watch out for.

## ESLint

ESLint must pass clean. No disabling rules inline without a comment. `npm run lint` is part of the definition of done.

## Environment variables

Validate all required environment variables at startup in a single place (`src/server/env.ts`). Export typed, validated values from there — never read `process.env` directly elsewhere in the codebase. If a required variable is missing, throw a clear error immediately so the app fails fast rather than failing silently at the point of use.

## Dependencies

Do not add a new package without recording the reason in `docs/decisions.md` first. Include what alternatives were considered and why this one was chosen.

## Error handling

Handle errors explicitly. Do not swallow exceptions silently. API routes return structured errors with an appropriate HTTP status. Server functions throw typed errors or return a discriminated union — callers decide how to surface them.
