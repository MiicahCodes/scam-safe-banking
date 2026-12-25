# Implementation Plan

## Overview

This plan builds the Safe send backend test-first. Each piece has a test step followed by a code step. The test step writes tests, runs them, confirms they fail for the right reason, and is committed on its own. It may add a minimal stub so `npm run build` and `npm run lint` still pass. The code step makes the tests pass and is committed separately. Work happens on the branch `feat/safe-send-backend`.

Test names start with the criterion ID, for example `SS-4.2:`. Commit messages use the task number as the ID, for example `test(safe-send): SS-T2.1 pause rule examples` and `feat(safe-send): SS-T2.2 add pause rule`.

## Tasks

- [x] 1. Set up dependencies, schema, and the test database
  - [x] 1.1 Create the branch and add dependencies
    - Create `feat/safe-send-backend` from `main`.
    - Add an entry to `docs/decisions.md` for `zod` and `fast-check`: reason, alternatives considered (Valibot, hand-written checks, example-only tests), and why these were chosen.
    - Install `zod` as a dependency and `fast-check` as a dev dependency.
    - Keep a `postinstall` script in `package.json` that runs `prisma generate`, so the Vercel build generates the client. The script is already there, so only confirm it.
    - Add an optional `TEST_DATABASE_URL` to `src/server/env.ts` and `.env.example`, defaulting to the `scamsafe_test` database on the local Docker Postgres.
    - _Requirements: 9.1_
  - [x] 1.2 Add the Prisma models
    - Add the `PaymentStatus` and `HoldReason` enums and the `Account`, `Payee`, and `Payment` models from the design. Keep `HealthCheck`.
    - Run `npm run db:push` for the demo database and generate the client.
    - _Requirements: 3.1, 3.2_
  - [x] 1.3 Build the database test harness
    - Add a Vitest global setup that creates `scamsafe_test` if needed and runs `prisma db push` against it.
    - Add `src/test/db.ts` with a helper that points `DATABASE_URL` at `TEST_DATABASE_URL` and refuses to run unless the database name ends in `_test`.
    - Database test files start with `// @vitest-environment node`.
    - _Requirements: 3.1_
  - [x] 1.4 Write database tests for saving a payment and its status
    - `src/test/payment-model.test.ts`. `SS-3.1:` saves a payment with every field and reads it back. `SS-3.2:` rejects a status outside the four allowed values. `SS-3.1:` updates a payment's status and `updatedAt` changes.
    - These describe behaviour the schema already gives, so they cannot fail first. Show they can fail by temporarily removing an enum value, then restore it.
    - _Requirements: 3.1, 3.2_

- [x] 2. Pause rule
  - [x] 2.1 Write the pause rule example tests and a stub
    - Add `src/server/pauseRule.ts` with the types and a stub that always passes.
    - `src/test/pauseRule.test.ts`: `SS-1.1` to `SS-1.7` at the boundaries (49,999 and 50,000 cents, a known payee at a large amount, each keyword, mixed letter case, both reasons together, a clean payment, the same input twice giving equal results). Confirm they fail.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
  - [x] 2.2 Implement `pauseRule`
    - Port the rule from `fakePauseRule`, reading `LARGE_NEW_PAYEE_AMOUNT_CENTS` from `src/lib/limits.ts`.
    - Make task 2.1 pass.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

- [x] 3. Hold decision
  - [x] 3.1 Write the hold decision example tests and a stub
    - Move `isSuspiciousResult` to `src/lib/isSuspiciousResult.ts` and update its importers (`fakeDecisions.ts`, `useMessageChecker.ts`).
    - Add `src/server/holdDecision.ts` with a stub that always proceeds.
    - `src/test/holdDecision.test.ts`: `SS-2.1` to `SS-2.5`, including a suspicious message with every answer no, an unflagged link on a sent code, and each suspicious verdict. Confirm they fail.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  - [x] 3.2 Write the property test for the hold decision
    - **Property 1: The hold decision matches the reference table**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**
  - [x] 3.3 Implement `holdDecision`
    - Port the rule from `fakeHoldDecision`. Make tasks 3.1 and 3.2 pass.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4. Seed data and reset
  - [x] 4.1 Write the seed tests and a stub
    - Add `src/server/seed.ts` with a `resetDemoData` stub that does nothing.
    - `src/test/seed.test.ts` against the test database: `SS-3.3` balance of 1,245,000 cents. `SS-3.4` the three payees with ids `water-board`, `dr-patel`, `corner-deli`. `SS-3.5` the three sent payments with their amounts and dates. `SS-3.6` loading twice gives the same state. `SS-12.2:` after extra payments and payees exist, a reset removes them and restores the seed. Confirm they fail.
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 12.2_
  - [x] 4.2 Implement the seed
    - Implement `resetDemoData` in one transaction, using noon UTC timestamps.
    - Add `prisma/seed.ts` and the `prisma.seed` entry in `package.json`, and update the README setup line to run it.
    - Run the seed on the demo database. Make task 4.1 pass.
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 12.2_

- [x] 5. Payment service
  - [x] 5.1 Write the create-payment tests and stubs
    - Add `src/server/payments.ts` with stubs for all four functions that return `{ ok: false, error: "not-found" }`.
    - `src/test/payments-create.test.ts` against the test database: `SS-4.1` a saved payee id gives the saved name and not new. `SS-4.2` a name matching a saved payee in a different letter case is still new. `SS-4.3` an unknown payee id saves nothing. `SS-4.5` a passing payment is `sent`, the balance drops, and the payment appears in the DB once. `SS-4.6` a risky payment is `paused`, the balance is unchanged, and the pause reasons come back. `SS-4.7` zero and negative amounts. `SS-4.8` an amount of balance plus one saves nothing, and an amount equal to the balance succeeds. `SS-6.2` a sent new payee joins the saved payees, and a same-name payee is not added twice. Confirm they fail.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 6.1, 6.2_
  - [x] 5.2 Implement `createPayment` and `markSent`
    - Implement the guarded updates in one `$transaction`, as in the design. Make task 5.1 pass.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 6.1, 6.2_
  - [x] 5.3 Write the answers, release, and cancel tests
    - `src/test/payments-lifecycle.test.ts` against the test database: `SS-5.2` no warning signs sends and debits. `SS-5.3` a yes answer holds with reason `questions`, and a suspicious message holds with `suspicious-message`, both with the balance unchanged. `SS-5.4` missing, unknown, and non-yes/no answers are rejected at the service boundary. `SS-5.5` answers for a `held`, `sent`, or `cancelled` payment are rejected. `SS-6.3` a held payment whose amount now exceeds the balance stays `held` and the balance is unchanged. `SS-6.4` two simultaneous releases debit once. `SS-7.1` release sends, debits, and clears the hold reason. `SS-7.2` cancel works from `paused` and `held` and changes no money. `SS-7.3` release is refused for every status other than `held`. `SS-7.4` cancel is refused for `sent` and `cancelled`. `SS-7.5` an id that does not exist gives `not-found`. Confirm they fail.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 7.5_
  - [x] 5.4 Implement `submitAnswers`, `releasePayment`, and `cancelPayment`
    - Reuse `markSent`. Make task 5.3 pass.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 6. Account summary
  - [x] 6.1 Write the account summary tests and a stub
    - Add `src/server/account.ts` with a `getAccountSummary` stub.
    - `src/test/account.test.ts` against the test database: `SS-8.1` balance, payees, and recent payments after a seed. `SS-8.2` each recent payment has exactly `id`, `payee`, `amountCents`, `createdAt`, `status`. `SS-8.3` one payment per status shows only `sent` and `held`, newest first, at most five. Confirm they fail.
    - _Requirements: 8.1, 8.2, 8.3_
  - [x] 6.2 Implement `getAccountSummary`
    - Make task 6.1 pass.
    - _Requirements: 8.1, 8.2, 8.3_

- [x] 7. Checkpoint: server logic
  - Run `npm run build`, `npm run lint`, and `npm test`. Ask the user if questions arise.

- [x] 8. HTTP layer and routes
  - [x] 8.1 Write the route tests and route stubs
    - Add the six route files under `src/app/api/` returning 501, plus `src/types/api.ts`.
    - `src/test/api-routes.test.ts`: bad input without a database: `SS-9.2` invalid JSON and wrong types. `SS-9.3` payee name of 80 and 81 characters, empty and spaces-only, memo of 200 and 201 characters. `SS-9.5` an amount of 10.5. `SS-9.4` both `payeeId` and `newPayeeName`, and neither. `SS-9.1` a malformed payment id. `SS-5.4` missing and unknown question ids. `SS-4.7` the zero-amount message. `SS-9.6` a 409 for a wrong status and for insufficient funds, with the messages from the design. `SS-9.7` and `SS-9.8` a mocked service that throws gives the generic 500 and one logged error.
    - Happy paths against the test database: `SS-4.5`, `SS-4.6`, `SS-5.2`, `SS-7.1`, `SS-7.2`, `SS-8.1`, `SS-12.2` through the routes. `SS-9.9` responses contain exactly the documented keys. `SS-7.5` unknown id gives 404. Confirm they fail.
    - _Requirements: 4.5, 4.6, 4.7, 5.2, 5.4, 7.1, 7.2, 7.5, 8.1, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 12.2_
  - [x] 8.2 Write the property test for safe errors
    - **Property 2: Unexpected errors never leak**
    - **Validates: Requirements 9.7**
  - [x] 8.3 Implement the Zod schemas and HTTP helpers
    - `src/server/schemas.ts` and `src/server/http.ts` as in the design, with the plain-language messages.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9_
  - [x] 8.4 Implement the six routes
    - Each route parses with Zod, calls one server function, and returns the mapped response. Make tasks 8.1 and 8.2 pass.
    - _Requirements: 4.5, 4.6, 5.2, 7.1, 7.2, 7.5, 8.1, 9.9, 12.2_

- [x] 9. API client
  - [x] 9.1 Write the API client tests and a stub
    - Add `src/lib/api.ts` with stubs that return an error.
    - `src/test/api-client.test.ts` with a stubbed `fetch`: `SS-10.1` each function calls the right URL and method, sends the right body, and returns data. An error body returns its message. `SS-10.2` a rejected `fetch` and a non-JSON body return "We couldn't reach Harborlight. Please try again." Confirm they fail.
    - _Requirements: 10.1, 10.2_
  - [x] 9.2 Implement the API client
    - Make task 9.1 pass.
    - _Requirements: 10.1, 10.2_

- [x] 10. Frontend state and hooks
  - [x] 10.1 Write the screen and hook tests
    - Add `id` to `CurrentPayment` and to the test fixtures. Update `renderScreen` and the existing tests that build payments so they compile.
    - New and updated tests with `vi.mock("@/lib/api")`: `SS-10.3` the send form calls `createPayment` with `payeeId` for a saved payee and `newPayeeName` for "Someone new", and goes to `/sent` or `/questions` by status. `SS-11.6` and `SS-11.7` payees and the balance check come from the summary. `SS-10.4` the questions screen sends answers and the stored message check, and goes to `/sent` or `/held`. `SS-10.8` the pause reasons shown come from state. `SS-10.5` and `SS-10.6` release and cancel call the API from the held, confirm-release, and check screens. `SS-10.7` every failing call shows the message, does not navigate, and keeps the entered data. `SS-13.2` changing the first answer from Yes to No clears the stored check result. `SS-10.10` the Check a message screen still uses `fakeMessageCheck`. Confirm they fail for the right reason.
    - _Requirements: 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.10, 11.6, 11.7, 13.2_
  - [x] 10.2 Implement the state, hooks, and error note
    - Update `prototypeState.tsx`, `useSendMoneyForm`, `useScamQuestions`, and `usePaymentActions`. Add `useAccountSummary` and `ApiErrorNote` with a render test.
    - Delete `fakePauseRule` and `fakeHoldDecision` and their tests (`SS-10.9`), and update the header comment of `fakeDecisions.ts`.
    - Show `ApiErrorNote` and loading states on the send, questions, held, and confirm-release screens. Make task 10.1 pass.
    - _Requirements: 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 11.6, 11.7, 13.2_

- [x] 11. Dashboard and Reset demo
  - [x] 11.1 Write the Dashboard tests
    - `SS-11.1` balance and recent payments come from the summary. `SS-11.4` the loading text. `SS-11.5` the error and "Try again", and Try again reloads. `SS-8.4` a held row shows "On hold" with an icon. `SS-8.5` a sent row does not. `SS-11.2` and `SS-11.3` a refetch after a send shows the lower balance, and after a cancel shows the same one. `SS-12.1` the Reset demo button text, subtle style, and 44px height. `SS-12.3` and `SS-12.4` a successful reset reloads the summary and clears the payment state. `SS-12.5` a failed reset shows an error and keeps the view. Extend the touch-target and text-size tests. Confirm they fail.
    - _Requirements: 8.4, 8.5, 11.1, 11.2, 11.3, 11.4, 11.5, 12.1, 12.3, 12.4, 12.5_
  - [x] 11.2 Implement the Dashboard changes
    - Add `formatDate` to `src/lib/format.ts` and `useResetDemo`. Rewrite the Dashboard page to use `useAccountSummary`, the "On hold" badge, and the Reset demo button. Make task 11.1 pass.
    - _Requirements: 8.4, 8.5, 11.1, 11.2, 11.3, 11.4, 11.5, 12.1, 12.3, 12.4, 12.5_

- [x] 12. Decisions from `decisions.md`
  - [x] 12.1 Write the tests
    - `SS-13.1` a zero or negative amount on the send form shows "Please enter an amount greater than zero." under the field. `SS-13.3` the number in the held and confirm-release cards is a link with the `tel:` href from `bank.ts`. `SS-13.4` the link is at least 44px tall. Confirm they fail.
    - _Requirements: 13.1, 13.3, 13.4_
  - [x] 12.2 Implement
    - Remove `min={0.01}` from the amount field. Make the number in `CallUsCard` (card variant) an `Anchor` with `BANK_PHONE_HREF`. Make task 12.1 pass.
    - Mark the three entries in `docs/decisions.md` as built.
    - _Requirements: 13.1, 13.3, 13.4_

- [x] 13. Final checkpoint
  - Run `npm run build`, `npm run lint`, and `npm test`; all must pass.
  - Walk the demo by hand: send a small payment, then reset. Send $600 to someone new and answer No to every question. Send $600 to someone new and answer Yes, then release and cancel. Check the balance after each. Stop the database and confirm the Dashboard shows the error and no stack trace appears.
  - Write the AI log entry and open the pull request for `feat/safe-send-backend`.

## Review fixes

Findings from the code review of this branch against `main`. Nothing here is started.

- [x] 14. Make every test run against the test database by default
  - Review finding (checklist 9 and 10). `vitest.config.mts` loads `.env`, so `DATABASE_URL` is the demo database unless a test calls `useTestDatabase()`. A new database test that forgets the call would run `resetDemoData` against the demo data. Separately, `src/server/env.ts` holds a literal connection string as the `TEST_DATABASE_URL` default.
  - [x] 14.1 Write the test
    - A test that, with no setup call, the `DATABASE_URL` seen by a test file ends in `_test`, and that the test URL is derived from `DATABASE_URL` by swapping the database name and not from a literal in `env.ts`. Confirm it fails.
    - _Requirements: 3.1, 3.6_
  - [x] 14.2 Fix it
    - Set `DATABASE_URL` to the test URL for the whole test run in `vitest.config.mts`, derive the test URL in `env.ts` when `TEST_DATABASE_URL` is not set, and drop the literal.
    - _Requirements: 3.1, 3.6_

- [x] 15. Show text in the recent payments card when there is nothing to list
  - Review finding (checklist 2). The Dashboard's Recent payments card is an empty heading while loading, after a load error, and when the list is empty.
  - [x] 15.1 Write the test
    - Dashboard render tests: an empty `recentPayments` shows "No recent payments yet."; a failed load shows no empty table. Confirm they fail.
    - _Requirements: 8.1, 11.4, 11.5_
  - [x] 15.2 Fix it
    - Show the empty-state text in `src/app/page.tsx`, and hide the card body while loading or after an error.
    - _Requirements: 8.1, 11.4, 11.5_

- [x] 16. Map the hold reason to and from the database in one place
  - Review finding (checklist 7). `toView` and `submitAnswers` in `src/server/payments.ts` each convert `suspicious-message` and `suspicious_message` by hand.
  - [x] 16.1 Write the test
    - A unit test for `toDbHoldReason` and `fromDbHoldReason` for both reasons and null. Add a minimal stub so the build passes. Confirm it fails.
    - _Requirements: 5.3_
  - [x] 16.2 Fix it
    - Implement the two functions and use them in `toView` and `submitAnswers`. Existing lifecycle tests stay green.
    - _Requirements: 5.3_

- [x] 17. Let Margaret review a held payment from the Dashboard
  - Decision from the review: a held row on the Dashboard links back to the held screen, with a route to fetch a payment. The check result is stored with the payment so the held wording stays true after a reload.
  - [x] 17.1 Write the server tests
    - Add `messageCheck Json?` to the `Payment` model and push it to the test database, with a `getPayment(id)` stub returning `not-found`. Tests: `SS-14.3` the check sent with the answers is stored on a held payment (and none when none was sent). `SS-14.1` `getPayment` returns status, hold reason, and the stored check. `SS-14.2` an unknown id gives `not-found`. Route tests: `SS-14.1` GET `/api/payments/[id]` returns `{ payment }`, `SS-14.2` malformed id gives 400 and unknown id 404. Update the response-key test (`SS-9.9`) for the new `messageCheck` key. Confirm they fail.
    - _Requirements: 14.1, 14.2, 14.3_
  - [x] 17.2 Implement the server side
    - Store `messageCheck` in `submitAnswers`, return it in `toView`, implement `getPayment`, and add `GET` to `src/app/api/payments/[id]/route.ts`. Add `getPayment` to the API client with a test.
    - _Requirements: 14.1, 14.2, 14.3_
  - [x] 17.3 Write the Dashboard tests
    - With the API mocked: `SS-14.4` a held row shows a "Review payment" button at least 44px tall and a sent row does not. `SS-14.5` choosing it loads the payment, restores it in state with its hold reason and check, and goes to `/held`. `SS-14.6` a payment that is no longer held, or a failed load, shows the message and stays on the Dashboard. Confirm they fail.
    - _Requirements: 14.4, 14.5, 14.6_
  - [x] 17.4 Implement the Dashboard review button
    - Add `useReviewHeldPayment` in `src/lib/` and the button in `src/app/page.tsx`, with `ApiErrorNote` for failures.
    - _Requirements: 14.4, 14.5, 14.6_

- [x] 18. Put Reset demo behind DEMO_MODE
  - Decision from the review: Reset demo stays on for the deployed demo, behind an environment flag that is on in Vercel and off by default.
  - [x] 18.1 Write the tests
    - `SS-15.1` `DEMO_MODE` is on only for the value `true`. `SS-15.2` with it off, the reset route answers 403 "Reset isn't available here." and the data is unchanged. `SS-15.3` with it on, reset works as before. `SS-15.4` the account summary has `demoMode`, and the Dashboard shows Reset demo only when it is true. Confirm they fail.
    - _Requirements: 15.1, 15.2, 15.3, 15.4_
  - [x] 18.2 Implement the flag
    - Add `DEMO_MODE` to `src/server/env.ts`, `.env.example` (`true` for local use), the reset route, `getAccountSummary`, and the Dashboard. Add a README section saying `DEMO_MODE=true` is set in Vercel and is off by default (`SS-15.5`). Tell the user to set the variable in the Vercel dashboard, since it cannot be done from the repo.
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

- [x] 19. Add a calm note under the other scam questions
  - Review finding (checklist 2). Only the first question responds to Yes. The other three say nothing about why they matter.
  - [x] 19.1 Write the tests
    - Render tests with `renderScreen`: `SS-16.1` to `SS-16.3` each of the three questions shows its exact note after Yes, with an icon. `SS-16.4` the note text is at least 18px (follow `text-size.test.tsx`) and no note contains "scam". `SS-16.5` changing the answer to No removes the note. `SS-16.6` the first question shows no note. A render test for the new `AnswerNote` component. Confirm they fail.
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_
  - [x] 19.2 Implement the notes
    - Add `yesNote` to the three questions in `src/lib/questions.ts`, an `AnswerNote` component in `src/components/`, and render it in `src/app/questions/page.tsx`.
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_

## Notes

- Estimated time is about two hours if the tests are kept small. If time runs short, cut in this order: the two property tests (tasks 3.2 and 8.2) fall back to the example tests, then the Reset demo UI (task 11 reset parts), while keeping the seed. Nothing else is safe to cut: the pure rules, the transaction guards, and the safe-error handling are the point of the spec.
- The failing-test commit for each pair must still pass `npm run lint` and `npm run build`. Add a stub in the same commit when a test needs a function that does not exist yet.
- The database tests use the `scamsafe_test` database only. The seed and reset delete data, so the harness refuses any other database name.
- The browser sending its own message check result is temporary (see the design). The Check a message spec removes it.
- Review findings become tasks under a "Review fixes" heading in this file before they are fixed.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1", "3.1"] },
    { "id": 2, "tasks": ["1.3", "3.2"] },
    { "id": 3, "tasks": ["1.4", "2.2", "3.3", "4.1"] },
    { "id": 4, "tasks": ["4.2"] },
    { "id": 5, "tasks": ["5.1", "6.1"] },
    { "id": 6, "tasks": ["5.2", "6.2"] },
    { "id": 7, "tasks": ["5.3"] },
    { "id": 8, "tasks": ["5.4"] },
    { "id": 9, "tasks": ["7"] },
    { "id": 10, "tasks": ["8.1"] },
    { "id": 11, "tasks": ["8.2"] },
    { "id": 12, "tasks": ["8.3"] },
    { "id": 13, "tasks": ["8.4"] },
    { "id": 14, "tasks": ["9.1"] },
    { "id": 15, "tasks": ["9.2"] },
    { "id": 16, "tasks": ["10.1"] },
    { "id": 17, "tasks": ["10.2"] },
    { "id": 18, "tasks": ["11.1", "12.1"] },
    { "id": 19, "tasks": ["11.2", "12.2"] },
    { "id": 20, "tasks": ["13"] },
    { "id": 21, "tasks": ["14.1", "15.1", "16.1"] },
    { "id": 22, "tasks": ["14.2", "15.2", "16.2"] },
    { "id": 23, "tasks": ["17.1", "18.1", "19.1"] },
    { "id": 24, "tasks": ["17.2", "18.2", "19.2"] },
    { "id": 25, "tasks": ["17.3"] },
    { "id": 26, "tasks": ["17.4"] }
  ]
}
```
