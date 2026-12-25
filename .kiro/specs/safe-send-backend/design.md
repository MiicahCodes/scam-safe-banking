# Design Document

## Overview

This design replaces the browser-only fakes in Safe send with a real backend, while keeping the screens and their flow the same. The work has four parts:

1. **Pure rules** in `src/server/`: `pauseRule.ts` and `holdDecision.ts`, with the same rules as `fakePauseRule` and `fakeHoldDecision`.
2. **Storage**: three Prisma models (`Account`, `Payee`, `Payment`) and a seed that is also the Reset demo.
3. **Six API routes**, each a few lines: parse with Zod, call one `src/server/` function, map the result to a response.
4. **A small API client** in `src/lib/api.ts`. The existing hooks call it instead of the fakes.

### Key decisions

| Decision | Choice | Why |
|---|---|---|
| Payee identity | Form sends `payeeId` for a saved payee or `newPayeeName` for "Someone new". The server sets `isNewPayee`. | The client cannot claim a payee is known. "Someone new" is always new, even when the name matches, because a scammer can use a name Margaret knows. |
| Moving money | Conditional `updateMany` calls inside one `$transaction`: a status guard, then a balance guard. | Two requests cannot both send the same payment, and the balance cannot go negative. No locks or retries needed. |
| Statuses | Prisma enum `paused / held / sent / cancelled`. | `paused` means the payment exists but is waiting for answers. It needs no balance change and is hidden from the Dashboard. |
| Hold reason | Prisma enum `questions / suspicious_message`, converted to `"suspicious-message"` at the API boundary. | Prisma enum names cannot contain hyphens. The existing client type stays the same. |
| Recent payments | Up to five `sent` or `held` payments, newest first, by `createdAt`. | Matches the prototype's list and shows "On hold" without a new table. |
| Reset | `resetDemoData()` in `src/server/seed.ts`, used by both `prisma/seed.ts` and `POST /api/demo/reset`. | One definition of the seed data. |
| New dependencies | `zod` (dependency) and `fast-check` (dev dependency). Both are recorded in `docs/decisions.md` before use. | Zod validates every request. fast-check runs the property tests on the hold decision and on safe errors. Both are already in `node_modules` through other packages, but are not declared. |
| Shared constants | `src/server/` imports `LARGE_NEW_PAYEE_AMOUNT_CENTS` from `src/lib/limits.ts` and the question ids from `src/lib/questions.ts`. | The screens use the same values for their wording. The server still never imports from `components/` or `app/`. |

### Temporary and demo-only choices

- **Temporary:** the browser sends its `fakeMessageCheck` result with the answers (`messageCheck` field). The browser could claim a message was clean, so this is not safe for production. The Check a message spec replaces it with a result the server stores and looks up itself, and removes the `messageCheck` field.
- **Demo only:** `POST /api/demo/reset` has no protection beyond `DEMO_MODE`, which is on in Vercel and off by default. A real bank would never expose it.
- **Not built:** held payments do not reserve money. Two held payments can add up to more than the balance, and the second release then fails with the "not enough" message. This is recorded in `docs/decisions.md` and the README.
- A `paused` payment that Margaret walks away from stays `paused` forever. It is hidden from the Dashboard, and hold expiry is deferred.

## Architecture

```mermaid
graph TD
    subgraph Browser
        Screens["Pages (unchanged layout)"]
        Hooks["Hooks in src/lib/\nuseSendMoneyForm, useScamQuestions,\nusePaymentActions, useAccountSummary,\nuseResetDemo"]
        State["prototypeState.tsx"]
        Client["api.ts (API client)"]
    end

    subgraph Routes["src/app/api/ (thin)"]
        R1["GET /api/account"]
        R2["POST /api/payments"]
        R3["POST /api/payments/[id]/answers"]
        R4["POST /api/payments/[id]/release"]
        R5["POST /api/payments/[id]/cancel"]
        R6["POST /api/demo/reset"]
    end

    subgraph Server["src/server/"]
        Http["http.ts + schemas.ts (Zod, error mapping)"]
        Pause["pauseRule.ts (pure)"]
        Hold["holdDecision.ts (pure)"]
        Payments["payments.ts"]
        Account["account.ts"]
        Seed["seed.ts"]
    end

    DB[("Postgres via Prisma")]

    Screens --> Hooks
    Hooks --> State
    Hooks --> Client
    Client -->|fetch| Routes
    Routes --> Http
    Routes --> Payments
    Routes --> Account
    Routes --> Seed
    Payments --> Pause
    Payments --> Hold
    Payments --> DB
    Account --> DB
    Seed --> DB
```

### Payment lifecycle

```mermaid
stateDiagram-v2
    [*] --> paused: create, pause rule says pause
    [*] --> sent: create, pause rule passes (debit)
    paused --> sent: answers, no warning signs (debit)
    paused --> held: answers, warning signs
    paused --> cancelled: cancel
    held --> sent: release (debit)
    held --> cancelled: cancel
    sent --> [*]
    cancelled --> [*]
```

Only the transitions into `sent` change the balance.

## Components and Interfaces

### Pure rules

```ts
// src/server/pauseRule.ts
export interface PauseRuleInput { isNewPayee: boolean; amountCents: number; memo: string }
export function pauseRule(input: PauseRuleInput): PauseDecision  // PauseDecision from types/payment.ts

// src/server/holdDecision.ts
export function holdDecision(answers: Answers, messageCheck: MessageCheckResult | null): HoldDecision
```

`pauseRule` keeps the keyword list and reason order from `fakePauseRule`: the amount reason first, then one `memo-keyword` reason per keyword found. `holdDecision` is the body of `fakeHoldDecision`. Both call `isSuspiciousResult`, which moves from `fakeDecisions.ts` to `src/lib/isSuspiciousResult.ts` so the server and the Check a message hook share one definition. The Check a message spec moves it into `src/server/`.

### Payment service (`src/server/payments.ts`)

```ts
type ServiceError = "not-found" | "wrong-status" | "insufficient-funds" | "unknown-payee" | "invalid-amount" | "invalid-answers";
type Result<T> = { ok: true; value: T } | { ok: false; error: ServiceError };

createPayment(input: CreatePaymentInput): Promise<Result<{ payment: PaymentView; pauseReasons: PauseReason[] }>>
submitAnswers(id: string, answers: Answers, messageCheck: MessageCheckResult | null): Promise<Result<{ payment: PaymentView }>>
releasePayment(id: string): Promise<Result<{ payment: PaymentView }>>
cancelPayment(id: string): Promise<Result<{ payment: PaymentView }>>
```

An internal `markSent(tx, id, allowedFrom)` does the transition into `sent`. It is the only code that changes the balance:

1. `payment.updateMany({ where: { id, status: { in: allowedFrom } }, data: { status: "sent", holdReason: null } })`. A count of 0 means a wrong status or no such payment.
2. `account.updateMany({ where: { id, balanceCents: { gte: amount } }, data: { balanceCents: { decrement: amount } } })`. A count of 0 throws `InsufficientFunds`, which rolls back step 1.
3. If `isNewPayee` and no payee has the same name (case-insensitive), `payee.create`.

`createPayment` checks the amount against the balance first, so an over-balance payment is never saved. It then creates the payment as `paused` and, when the pause rule passes, calls `markSent` in the same transaction.

When `markSent` finds a count of 0 it looks the payment up once, to answer `not-found` or `wrong-status`. `cancelPayment` uses the same pattern with `allowedFrom: [paused, held]`.

### Account service (`src/server/account.ts`)

`getAccountSummary(): Promise<AccountSummary>` reads the single account (`MARGARET_ACCOUNT_ID = "margaret"`), its payees ordered by name, and the five most recent `sent` or `held` payments. It returns only the fields in the API types below.

### Seed (`src/server/seed.ts`)

`resetDemoData(client)` runs in one transaction. It deletes all payments and payees, upserts the account with a balance of 1,245,000 cents, and creates the payees (ids `water-board`, `dr-patel`, `corner-deli`) and the three sent payments. Seeded payments use noon UTC timestamps so the date shown does not shift across time zones. `prisma/seed.ts` calls it, and `package.json` gets a `prisma.seed` entry. The same function backs the reset route, so running it twice leaves the same state.

### HTTP layer (`src/server/http.ts`, `src/server/schemas.ts`)

- `schemas.ts` holds the Zod schemas: `createPaymentSchema` (exactly one of `payeeId` and `newPayeeName`, trimmed name 1–80 characters, integer `amountCents`, memo up to 200 characters), `answersSchema` (strict object with every question id from `QUESTIONS`, each `"yes"` or `"no"`, plus an optional `messageCheck`), and `paymentIdSchema`.
- `http.ts` exports `readJson(request)`, `errorResponse(status, code, message)`, `serviceErrorResponse(error)`, and `withErrorHandling(handler)`. The wrapper catches anything thrown, logs it with `console.error`, and returns the generic 500.

A route then reads like this:

```ts
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrorHandling(async () => {
    const { id } = paymentIdSchema.parse(await ctx.params);
    const result = await releasePayment(id);
    return result.ok ? NextResponse.json(result.value) : serviceErrorResponse(result.error);
  });
}
```

Next 16 passes `params` as a promise, so routes `await` it.

### API types (`src/types/api.ts`)

```ts
interface PaymentView { id: string; payee: string; amountCents: number; memo: string; isNewPayee: boolean; messageCheck: MessageCheckResult | null;
                        status: "paused" | "held" | "sent" | "cancelled"; holdReason: HoldKind | null }
interface AccountSummary { demoMode: boolean; balanceCents: number; payees: { id: string; name: string }[];
                           recentPayments: { id: string; payee: string; amountCents: number; createdAt: string; status: "sent" | "held" }[] }
interface ErrorResponse { error: { code: string; message: string } }
```

`CurrentPayment` in `types/payment.ts` gains `id: string`. Existing test fixtures such as `NEW_PAYEE_PAYMENT` get an id.

### Routes

| Route | Body | Success | Errors |
|---|---|---|---|
| `GET /api/account` | none | 200 `AccountSummary` | 500 |
| `POST /api/payments` | `{ payeeId } or { newPayeeName }`, `amountCents`, `memo` | 201 `{ payment, pauseReasons }` | 400 `invalid-request`, `invalid-amount`, `unknown-payee`; 409 `insufficient-funds`; 500 |
| `GET /api/payments/[id]` | none | 200 `{ payment }` | 400; 404 `not-found`; 500 |
| `POST /api/payments/[id]/answers` | `{ answers, messageCheck? }` | 200 `{ payment }` | 400 `invalid-answers`; 404 `not-found`; 409 `wrong-status`, `insufficient-funds`; 500 |
| `POST /api/payments/[id]/release` | none | 200 `{ payment }` | 400; 404; 409; 500 |
| `POST /api/payments/[id]/cancel` | none | 200 `{ payment }` | 400; 404; 409; 500 |
| `POST /api/demo/reset` | none | 200 `{ reset: true }` | 403 `demo-mode-off` when `DEMO_MODE` is not `true`; 500 |

Messages shown to Margaret:

| Code | Message |
|---|---|
| `invalid-amount` | Please enter an amount greater than zero. |
| `insufficient-funds` | You don't have enough in your account for this payment. |
| `unknown-payee` | Please choose who you're paying. |
| `invalid-answers` | Please answer every question with Yes or No. |
| `not-found` | We couldn't find that payment. |
| `wrong-status` | This payment has already been dealt with. |
| other validation failures | Something in that request wasn't right. Please check it and try again. |
| `demo-mode-off` | Reset isn't available here. |
| unexpected error | Something went wrong. Please try again. |

### Frontend

- **`src/lib/api.ts`** exports `getAccount`, `createPayment`, `submitAnswers`, `releasePayment`, `cancelPayment`, and `resetDemo`. Each returns `ApiResult<T> = { ok: true; data: T } | { ok: false; message: string }`. It uses the server's message when the body matches `ErrorResponse`, and "We couldn't reach Harborlight. Please try again." when `fetch` rejects or the body is not JSON.
- **`prototypeState.tsx`**: `startPayment(payment, pauseReasons)` stores the payment with its id and the pause reasons. `holdPayment`, `finishPayment`, and `clearPayment` keep their meaning. The state no longer computes anything.
- **`useAccountSummary()`** returns `{ summary, loading, error, reload }`. The Dashboard and `useSendMoneyForm` both use it.
- **`useSendMoneyForm`**: payees and balance come from the summary. On submit it validates with `validatePayment`, calls `createPayment`, then goes to `/sent` or `/questions` by `payment.status`. It exposes `submitting` and `submitError`.
- **`useScamQuestions`**: `pauseReasons` come from state. `submit` calls `submitAnswers` with the answers and `messageCheckResult`, then goes to `/sent` or `/held`. `setAnswer` clears `messageCheckResult` when the contacted-first answer becomes `no`.
- **`usePaymentActions`**: `sendAnyway` calls `releasePayment`, `cancel` calls `cancelPayment`, and `release` still routes a suspicious-message hold to `/confirm-release` first. It exposes `error` and `busy`.
- **`useResetDemo(onDone)`** calls `resetDemo`, then `clearPayment()` and `onDone()` (reload the summary). On failure it exposes an error and changes nothing.
- **`ApiErrorNote`** (`src/components/`): an icon plus the message, shown where a call failed. It never relies on colour alone.
- **Dashboard (`app/page.tsx`)**: reads `useAccountSummary()`. It shows "Loading your account…", or an error with a "Try again" button, or the summary. Held rows show a `Badge` reading "On hold" with a clock icon. The Reset demo button is `variant="subtle"`, `size="lg"`, with a line of help text: "Puts the demo back the way it started."
- **Send form**: the `min={0.01}` on the amount `NumberInput` is removed so zero reaches `validatePayment`, which already returns "Please enter an amount greater than zero."
- **`CallUsCard`**: the number in the `card` variant becomes an `Anchor href={BANK_PHONE_HREF}` with a minimum height of 44px, used by the held and confirm-release screens. The `plain` variant keeps its separate Call button.
- **`fakeDecisions.ts`**: `fakePauseRule` and `fakeHoldDecision` are deleted. `fakeMessageCheck` stays, and its header comment is updated.
- **Review a held payment**: `getPayment(id)` in the service and `GET /api/payments/[id]` return the payment with its stored `messageCheck`. The Dashboard row of a held payment gets a "Review payment" button. `useReviewHeldPayment` (in `src/lib/`) calls `getPayment`, then `startPayment`, `holdPayment` and `setMessageCheckResult`, and goes to `/held`. Storing the result matters because the held and confirm-release wording depends on it, and without it a restored payment could say "we have no record" when the real finding was a flagged link.
- **Demo mode**: `env.ts` exports `DEMO_MODE` (true only for the value `true`). The reset route returns 403 `demo-mode-off` when it is off. `getAccountSummary` returns `demoMode`, and the Dashboard shows Reset demo only when it is true. `.env.example` sets `DEMO_MODE=true` for local use, and the README says to set it in Vercel.
- **Answer notes**: `Question` in `src/lib/questions.ts` gains an optional `yesNote`. A new `AnswerNote` component (icon plus 18px text, no alarm words) renders it as a child of `YesNoQuestion` when the answer is yes. The first question has no `yesNote`.
- **`format.ts`**: gains `formatDate(iso)` for the Dashboard, giving a US date such as "Dec 10, 2026". It is the only place dates are formatted.

## Data Models

```prisma
enum PaymentStatus { paused held sent cancelled }
enum HoldReason    { questions suspicious_message }

model Account {
  id           String    @id            // "margaret"
  ownerName    String
  balanceCents Int
  payees       Payee[]
  payments     Payment[]
}

model Payee {
  id        String   @id @default(cuid())
  accountId String
  name      String
  createdAt DateTime @default(now())
  account   Account  @relation(fields: [accountId], references: [id])
  @@index([accountId])
}

model Payment {
  id          String        @id @default(cuid())
  accountId   String
  payeeName   String
  amountCents Int
  memo        String        @default("")
  isNewPayee  Boolean
  status      PaymentStatus
  holdReason  HoldReason?
  messageCheck Json?     // the fake check result sent with the answers; temporary, see above
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
  account     Account       @relation(fields: [accountId], references: [id])
  @@index([accountId, status, createdAt])
}
```

- Money is `Int` cents. `Int` holds up to about $21 million, which is enough for the demo, and the Zod schema caps `amountCents` at 1,000,000,000.
- The payment keeps the payee's name, not a foreign key, so the history survives a reset and the "new payee" fact is kept as it was at the time.
- The `HealthCheck` model stays.
- The schema is applied with `prisma db push`, as the README already says. The test database uses the same command.

## Error Handling

- **Validation** happens in the route through Zod. A bad body, bad JSON, or bad id returns 400 with the first issue's message, mapped to the plain-language table above. No Zod issue text is sent to the browser.
- **Service errors** map to fixed statuses: `invalid-amount` 400, `unknown-payee` 400, `invalid-answers` 400, `not-found` 404, `wrong-status` and `insufficient-funds` 409.
- **Unexpected errors** (including Prisma errors) are caught by `withErrorHandling`, logged with `console.error`, and answered with 500 and the generic message. The response never contains a stack, a Prisma message, or a table name.
- **Concurrency**: the status guard in `markSent` means a second simultaneous release gets `wrong-status` and debits nothing.
- **Client**: `api.ts` never throws. Every screen that calls it shows `ApiErrorNote`, stays put, and keeps what Margaret typed. Buttons show a loading state while a call is in flight, so a double tap does not send two requests.
- **No payment in state** (a page reload): `useRequirePayment` still sends Margaret back to `/send`.

## Testing Strategy

Tests are written before the code they cover, run to confirm they fail, and committed on their own, as the testing steering requires. Names start with the criterion ID, for example `SS-2.1:`.

| Layer | Approach | Covers |
|---|---|---|
| Pure rules | Vitest example tests for the pause rule; example tests plus one fast-check property for the hold decision (100 runs) | Requirements 1 and 2 |
| Database | Integration tests against real Postgres in a separate database `scamsafe_test`, created with `prisma db push` in a global setup. Tables are reset in `beforeEach` with `resetDemoData`. | Requirements 3 to 8, 12.2 |
| Routes | Tests call the exported `GET`/`POST` functions. Bad input, bad JSON, wrong status, and a mocked service that throws run without a database. Happy paths run against the test database. | Requirement 9, and the response shapes in 4 to 8 |
| API client | Vitest with a stubbed `fetch` | Requirement 10.1, 10.2 |
| Screens and hooks | Existing `renderScreen` tests with the API client mocked at the module boundary (`vi.mock("@/lib/api")`) | Requirements 8.4, 8.5, 10 to 13 |

Notes:

- **The test database must never be the demo database.** The seed and reset delete data. The test setup builds its URL from `TEST_DATABASE_URL` (default `postgresql://scamsafe:scamsafe@localhost:5433/scamsafe_test`) and refuses to run if the database name does not end in `_test`. `.env.example` gets the new line, and `src/server/env.ts` is the only place that reads it.
- **Database and route test files** start with `// @vitest-environment node`, because the default test environment is jsdom.
- **Do not mock the thing being tested.** Service tests use the real database. Route tests mock the service only for the error-path tests.
- **Concurrency test:** two `releasePayment` calls with `Promise.all` on one held payment must leave the balance debited once.
- **Atomicity test:** a held payment whose amount exceeds the balance must stay `held` with the balance unchanged.
- **Existing tests** that build a `CurrentPayment` get an `id`. Tests for `fakePauseRule` and `fakeHoldDecision` move to the new modules and the fake ones are deleted. Check a message tests stay as they are.
- **UI rules** (touch targets, text size, no colour-only state) are covered by the existing `touch-targets`, `text-size`, and `contrast` tests, extended to the new button, badge, and link.

## Correctness Properties

A property is a statement that holds for all valid inputs. Each one is tested with fast-check, at least 100 iterations, and tagged `Feature: safe-send-backend, Property N`. The pause rule (Requirement 1) has no property tests. Its boundaries, keywords, and determinism are covered by example tests. The rest of the criteria are checked with the example, edge-case, and integration tests above.

### Property 1: The hold decision matches the reference table

*For any* answers (each yes, no, or unanswered) and any message check result or null, `holdDecision` returns `hold` with `suspicious-message` when the result is not null and is suspicious (code verdict not `sent`, or link verdict `flagged`). Otherwise it returns `hold` with `questions` when any answer is yes. Otherwise it returns `proceed` with no reason.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

### Property 2: Unexpected errors never leak

*For any* error thrown inside a route, with any message and any stack, the response has status 500, the body is exactly `{ "error": { "code": "server-error", "message": "Something went wrong. Please try again." } }`, and the body contains neither the error's message nor its stack.

**Validates: Requirements 9.7**
