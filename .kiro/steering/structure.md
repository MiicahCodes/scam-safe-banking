# Project structure

```
src/
  app/          # Pages and API routes. Routing, page layout, and the theme.
  components/   # Reusable pieces of screen, shared by more than one page
  lib/          # Client-side helpers: hooks, formatting, shared state, and the prototype's fake data and decisions
  types/        # TypeScript types shared across folders
  server/       # Business logic that runs on the server. Called by API routes and server components
                # env.ts   validated environment variables (import instead of process.env)
                # db.ts    Prisma singleton
  test/         # All tests, named after the module under test
prisma/         # Prisma schema and migrations
docs/           # Plan, decisions, AI log, designs
.kiro/
  specs/        # Feature specs
  steering/     # Always-included Kiro context
```

## What goes where

**`app/`** holds the route files (`page.tsx`, `route.ts`, `layout.tsx`) and the theme. A page only reads state and arranges components. It has no handlers, no form state, and no business rules. If a page needs behavior, put it in a hook in `lib/` and call the hook.

**`components/`** holds pieces of screen that more than one page uses, or that make a page easier to read: `CallUsCard`, `ResultScreen`, `YesNoQuestion`, `MessageChecker`. A component takes props and renders. It does not decide where the user goes next. Every component has a render test.

**`lib/`** holds code that runs in the browser and is not a component:
- hooks that hold a screen's behavior (`useSendMoneyForm`, `useScamQuestions`, `usePaymentActions`, `useRequirePayment`)
- shared prototype state (`prototypeState.tsx`)
- small helpers (`format.ts`, `colors.ts`, `bank.ts`, `pauseReasonText.ts`, `validatePayment.ts`)
- the prototype's fake data and fake decisions (`prototypeData.ts`, `fakeDecisions.ts`). These are temporary stand-ins and are replaced by the real modules in `server/` when the safe-send and check-message specs are built.

**`types/`** holds types used in more than one folder, such as `CurrentPayment` and `MessageCheckResult`. Define a type here once and import it. Do not copy a type into a second file.

**`server/`** holds the real business logic: the pause rule, payments, message check, `env.ts`, and `db.ts`. It runs on the server, talks to the database, and never imports from `components/` or `app/`. Pages and API routes call into it, and it is built test-first.

**`test/`** holds every test: unit tests for `lib/` and `server/`, render tests for components and pages, and integration tests against the database. Name a file after the module it tests. Render tests use `renderScreen` from `test/renderScreen.tsx`, which supplies the theme and shared state.

## Rules of thumb

- Logic that appears twice moves to `lib/` (or `server/` once it is real business logic).
- Markup that appears twice moves to `components/`.
- Nothing outside `lib/bank.ts` types the bank phone number, and nothing outside `lib/format.ts` formats money.
