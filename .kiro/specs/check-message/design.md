# Design Document

## Overview

This design moves Check a message from the browser to the server. The work has five parts:

1. **Storage**: three new Prisma models (`SentMessage`, `MessageCheck`, `ApiCache`), seeded and reset with the rest of the demo data.
2. **Server logic** in `src/server/`: two pure finders (links, phone numbers), a pure verdict combiner, one client each for Google Safe Browsing and the FCC consumer complaints data, a hash-keyed cache, and `messageCheck.ts`, which puts them together.
3. **One new route**, `POST /api/message-checks`, and a change to the answers route so it takes a `messageCheckId` instead of a result.
4. **Screens**: the Check a message form calls the new route, shows the new link and phone wording, and offers three one-click sample messages. The Scam questions screen sends the check id.
5. **Removal** of `fakeMessageCheck`, `src/lib/fakeDecisions.ts`, and the fake sent-message data.

### Key decisions

| Decision | Choice | Why |
|---|---|---|
| What the server trusts | The answers route takes `messageCheckId` and loads the saved check. A `messageCheck` object from the browser is rejected. | The browser can no longer claim a message was clean. This removes the temporary note from the safe-send-backend spec. |
| Check ignored unless Q1 is Yes | `submitAnswers` ignores the check when "contacted first" is not Yes. | The check is only offered after a Yes. The server now enforces what the screen already does. |
| What is stored | `MessageCheck` has the three verdicts, the matched sent message, and a time. `ApiCache` has a SHA-256 hash, a kind, a verdict, and a time. | The message text, links and numbers are never written anywhere. A hash does not show anyone a link they do not already know. Someone who already knows a link can hash it and see that it was checked, so the cache is not a secret. |
| What is sent out | Safe Browsing gets the links. The FCC gets one phone number per lookup. | The text and the reference code never leave the server. |
| API key | The Safe Browsing key is sent in a header (`x-goog-api-key`), never in a URL. The FCC lookup needs no key. | URLs end up in logs and error messages. Headers do not. |
| Failure handling | Each external call has a 3 second limit. On failure the clients use a cached verdict (even an old one) or report `could-not-check`. Nothing throws. | `architecture.md`: an outage never fails the request. |
| Storage of verdicts | Plain `String` columns with TypeScript unions, checked when read. | Prisma enums cannot hold hyphens, and the hold-reason mapping showed the cost. The values never need a database constraint here. |
| Where the finders live | `src/server/messageText.ts`, pure. | Easy to test with many inputs, no database. |
| Shared rule | `isSuspiciousResult` stays in `src/lib/isSuspiciousResult.ts`. The Hold_Decision and the Check screen both import it. | One definition (Requirement 14.3). |
| Phone check source | The FCC consumer complaints data (`opendata.fcc.gov`, dataset `3xyp-aqkj`), one exact-match lookup per number. | The FTC API cannot filter by phone number. The FCC data can, needs no key, and answered in about 0.3 seconds when tried. See the limits below. |

### Limits to be honest about

- **The phone data is unverified.** It is consumer complaints, and a number can appear in it for a wrong reason. A match is worded "reported by other people, not verified". A miss is worded as "not found in the FCC's unwanted call reports", with "this does not mean it is safe".
- **The data is about a day old.** The newest record was about 24 hours old when checked, and the dataset is updated daily. A number reported today may not appear yet.
- **The live demo cannot show `reported`.** The sample numbers are in the fictional 555-01xx range, which never appears in the FCC data. Tests cover `reported` with a stubbed response.
- **One thing needs a real key.** That Safe Browsing's Lookup API flags the malware test page. The last task checks it. The malware test page is the address Google's own documentation shows as a matching example.
- **Safe Browsing free tier is non-commercial.** A real bank would use Web Risk. This goes in the README.
- **FCC request limits are not published for anonymous callers.** The cache and the `could-not-check` fallback cover a refusal. A real system would register an app token.
- **Saved checks pile up.** Only Reset demo deletes them. A real system would expire checks that no payment uses.

### What we found about the FTC API

The FTC Do Not Call reported calls API was the first choice in `product.md`. Its filters are the created and violation dates, state, city, area code, and the robocall flag. It has no filter for a phone number, and its area code filter is most likely the filer's area code, not the caller's. A number could only be found by scanning reports, which would miss most numbers. We could not open the FTC's own documentation page. The Microsoft connector page that mirrors the endpoint and the search result for the FTC page agree on the filter list. The decision is recorded in `docs/decisions.md`.

## Architecture

```mermaid
graph TD
    subgraph Browser
        CheckForm["MessageChecker (form, samples, results)"]
        Hook["useMessageChecker"]
        Qs["useScamQuestions"]
        Client["api.ts"]
    end

    subgraph Routes["src/app/api/"]
        R1["POST /api/message-checks"]
        R2["POST /api/payments/[id]/answers"]
    end

    subgraph Server["src/server/"]
        MC["messageCheck.ts"]
        Text["messageText.ts (pure finders)"]
        Verd["verdicts.ts (pure combine)"]
        SB["safeBrowsing.ts"]
        FCC["fccCalls.ts"]
        Cache["apiCache.ts"]
        Pay["payments.ts"]
        Hold["holdDecision.ts"]
    end

    DB[("Postgres: SentMessage, MessageCheck, ApiCache, Payment")]
    Google["Google Safe Browsing"]
    Fcc["FCC complaints data"]

    CheckForm --> Hook --> Client
    Qs --> Client
    Client --> R1
    Client --> R2
    R1 --> MC
    R2 --> Pay
    Pay --> Hold
    Pay --> DB
    MC --> Text
    MC --> Verd
    MC --> SB
    MC --> FCC
    MC --> DB
    SB --> Cache
    FCC --> Cache
    Cache --> DB
    SB -->|"links only"| Google
    FCC -->|"one number per lookup"| Fcc
```

### One check, step by step

```mermaid
sequenceDiagram
    participant U as Browser
    participant R as /api/message-checks
    participant M as messageCheck.ts
    participant D as Database
    participant G as Safe Browsing
    participant F as FCC
    U->>R: { code, message }
    R->>M: validated input
    M->>D: look up code in SentMessage
    par links
        M->>D: cached verdicts for links (hash)
        M->>G: uncached links only
    and numbers
        M->>D: cached verdicts for numbers (hash)
        M->>F: one lookup per uncached number
    end
    M->>D: save MessageCheck (verdicts only)
    M-->>U: { check: { id, verdicts, sentAt?, subject? } }
```

## Components and Interfaces

### Pure functions

```ts
// src/server/messageText.ts
export const MAX_LINKS = 10;
export const MAX_PHONE_NUMBERS = 3;
export function findLinks(text: string): string[];        // http(s) links, trimmed, unique, at most 10
export function findPhoneNumbers(text: string): string[]; // 10-digit strings, unique, at most 3

// src/server/verdicts.ts
export function combineLinkVerdicts(items: LinkOutcome[]): LinkVerdict;      // flagged > could-not-check > not-flagged; [] -> no-links
export function combinePhoneVerdicts(items: PhoneOutcome[]): PhoneVerdict;   // reported > could-not-check > not-found; [] -> no-numbers
export function normalizeCode(code: string | undefined): string;            // trim + upper case
```

`findLinks` matches `https?://` up to the next space, then strips trailing `.,;:!?)"'` characters. `findPhoneNumbers` matches the five formats in Requirement 3.2 with one pattern, strips non-digits, drops a leading `1` from an 11-digit number, and keeps 10-digit results.

### External clients

Both clients return one outcome per link or number and never throw.

```ts
// src/server/safeBrowsing.ts
export type LinkOutcome = "flagged" | "not-flagged" | "could-not-check";
export function checkLinks(links: string[]): Promise<Map<string, LinkOutcome>>;

// src/server/fccCalls.ts
export type PhoneOutcome = "reported" | "not-found" | "could-not-check";
export function formatForFcc(digits: string): string;   // "2255252587" -> "225-525-2587"
export function checkNumbers(numbers: string[]): Promise<Map<string, PhoneOutcome>>;
```

Shared steps, in `apiCache.ts` and a small `fetchWithTimeout(url, init, ms)` helper in `src/server/http.ts`:

1. `cacheKey(kind, value)` returns the SHA-256 hex of `kind:value`. `getFresh(key)` returns a verdict under 1 hour old. `getAny(key)` returns any cached verdict. `put(key, kind, verdict)` upserts.
2. For each link or number: use a fresh cached verdict if there is one.
3. For the rest, make the request. On success, cache and return the verdicts. On any failure, use `getAny` or `could-not-check`. Safe Browsing with no key skips the request and gives `could-not-check`.
4. `fetchWithTimeout` aborts after 3 seconds with an `AbortController`, so a stalled service cannot hold the request open.

**Safe Browsing request:** one `POST https://safebrowsing.googleapis.com/v4/threatMatches:find` for all uncached links, with the header `x-goog-api-key`. The body has `client` (`harborlight-demo`, `1.0`), the threat types `MALWARE`, `SOCIAL_ENGINEERING`, `UNWANTED_SOFTWARE`, `POTENTIALLY_HARMFUL_APPLICATION`, the platform `ANY_PLATFORM`, the entry type `URL`, and the links. A link is flagged when the response lists it under `matches[].threat.url`. An empty `{}` response means none matched.

**FCC request:** one `GET https://opendata.fcc.gov/resource/3xyp-aqkj.json` per uncached number, run in parallel, with the query `$select=count(*)` and `$where=caller_id_number='NNN-NNN-NNNN' OR advertiser_business_phone_number='NNN-NNN-NNNN'`. The response is a one-item list such as `[{"count":"0"}]`, and a count above 0 means `reported`. The number in the query is built from 10 digits by `formatForFcc`, so message text cannot reach the query. The query string is URL-encoded by `URLSearchParams`.

### Orchestrator (`src/server/messageCheck.ts`)

```ts
export function checkMessage(input: { code?: string; message: string }): Promise<MessageCheckResult>;
export function getMessageCheck(id: string): Promise<MessageCheckResult | null>;
```

`checkMessage` looks up the code, finds links and numbers, runs `checkLinks` and `checkNumbers` in parallel, combines the outcomes, saves a `MessageCheck`, and returns the result. The `message` and `code` variables are never passed to a log call, a database call, or an outbound request. Only the findings are.

### Changes to existing server code

- **`payments.ts`**: `submitAnswers(id, answers, messageCheckId)` loads the check with `getMessageCheck`, returns `unknown-check` (a new service error, 400, "We couldn't find that message check. Please check the message again.") when the id is not found, ignores the check when the contacted-first answer is not `yes`, runs `holdDecision`, and stores `messageCheckId` on a held payment. `toView` reads the check through the `check` relation.
- **`schemas.ts`**: `answersSchema` takes `messageCheckId: z.string().nullish()` and drops `messageCheck`. Because the schema is `strict`, a `messageCheck` field is rejected. New `checkMessageSchema`: `code` up to 40 characters (optional), `message` 1 to 5,000 characters after trimming, with the message "Please paste the message you want to check." for an empty message.
- **`seed.ts`**: `resetDemoData` also deletes `MessageCheck` and `ApiCache` rows and restores `SentMessage`. Payments are deleted first because they point to checks.
- **`env.ts`**: exports `GOOGLE_SAFE_BROWSING_API_KEY`, `undefined` when empty. The name does not start with `NEXT_PUBLIC_`.
- **`http.ts`**: gains `fetchWithTimeout`.

### Route

`src/app/api/message-checks/route.ts`: `POST`, wrapped in `withErrorHandling`, parses with `checkMessageSchema`, calls `checkMessage`, and returns `{ check }`. Success is always 200, because outages are reported as `could-not-check` verdicts.

### Frontend

- **`src/types/messageCheck.ts`**: `MessageCheckResult` becomes `{ id; codeVerdict; linkVerdict; phoneVerdict; sentAt?: string; subject?: string }`, with the verdict unions from the glossary. `date` is replaced by `sentAt`, an ISO string.
- **`src/lib/api.ts`**: new `checkMessage(code, message)`. `submitAnswers` takes `messageCheckId: string | null`.
- **`src/lib/useMessageChecker.ts`**: `submit` becomes async, with `checking` and `checkError` state. `runSample(sample)` sets the two fields and runs the check with those values. Inputs are kept on failure.
- **`src/lib/sampleMessages.ts`**: the three samples as data (label, code, text).
- **`src/lib/messageFindingText.ts`**: new `describeLinkVerdict(verdict)` and `describePhoneVerdict(verdict)` return the wording from Requirements 11.4 and 11.5, or `null` for `no-links` and `no-numbers`. The component only renders them.
- **`src/lib/format.ts`**: new `formatLongDate(iso)` for "November 1, 2026".
- **`src/components/MessageChecker.tsx`**: a "Try a sample message" group of three outline buttons above the form, a loading state on "Check this message", an `ApiErrorNote` for failures, and the link and phone sections.
- **`useScamQuestions`**: sends `messageCheckResult?.id ?? null`.
- **Removed**: `src/lib/fakeDecisions.ts`, `SENT_MESSAGES` and `SEEDED_BAD_URL` in `prototypeData.ts`, and tests that used them. Anything else in `prototypeData.ts` that nothing imports is removed in the same step.

### Sample messages

| Sample | Code | Text (summary) | Expected result |
|---|---|---|---|
| A real Harborlight message | `HBL-2026-0892` | Statement ready notice with `https://www.harborlight.example/statements` and the bank number 1-800-555-0199 | We sent this. Link not flagged or could not be checked. Number not found in the FCC reports. |
| A fake message with a dangerous link | `HBL-2026-9999` | "Your account is locked, verify now" with `http://testsafebrowsing.appspot.com/s/malware.html` and 1-800-555-0142 | No record. Link flagged when a Safe Browsing key is set. |
| A fake message asking for gift cards | none | "Pay the fee with gift cards" with `https://claim-your-refund.example/pay` and 1-800-555-0173 | No reference code. |

## Data Models

```prisma
model SentMessage {
  id        String         @id @default(cuid())
  code      String         @unique          // "HBL-2026-0892", upper case
  subject   String
  sentAt    DateTime
  checks    MessageCheck[]
}

model MessageCheck {
  id            String       @id @default(cuid())
  codeVerdict   String       // "sent" | "no-record" | "no-code"
  linkVerdict   String       // "flagged" | "not-flagged" | "could-not-check" | "no-links"
  phoneVerdict  String       // "reported" | "not-found" | "could-not-check" | "no-numbers"
  sentMessageId String?
  sentMessage   SentMessage? @relation(fields: [sentMessageId], references: [id])
  createdAt     DateTime     @default(now())
  payments      Payment[]
}

model ApiCache {
  key       String   @id                    // sha256 hex of "kind:value"
  kind      String                          // "link" | "phone"
  verdict   String
  checkedAt DateTime @default(now())
}

model Payment {
  // ...existing fields. The old messageCheck Json column is dropped when the answers route
  // switches to ids; until then the new fields sit next to it so every commit compiles.
  messageCheckId String?
  check          MessageCheck? @relation(fields: [messageCheckId], references: [id])
}
```

- `MessageCheck` has no column for text, links, numbers, or the entered code.
- Dropping the old `messageCheck Json` column loses its demo data. The test database setup passes `--accept-data-loss`, and the demo database is reset after the change.
- Seeded sent messages use noon UTC timestamps, as the payments do.

## Error Handling

| Situation | Behavior |
|---|---|
| No API key | `could-not-check`, no request, 200. |
| External service down, error status, bad JSON, or slower than 3 seconds | Cached verdict (any age) or `could-not-check`, 200. Only a fixed label and the error name are logged. Nothing is cached. The FCC data has no key, so only Safe Browsing can be "missing a key". |
| Empty message, bad JSON, or too long | 400 with a plain message. |
| Unknown `messageCheckId` | 400 `unknown-check`. |
| Unexpected error (for example a database error) | 500 with the generic message, through `withErrorHandling`. |
| Browser sends a `messageCheck` object | 400 (the answers schema is strict). |

The clients catch their own errors, so a failed fetch never reaches `withErrorHandling`. The pending Security review task that makes `withErrorHandling` log only the error name and code covers the remaining path.

## Testing Strategy

Tests are written first, run to confirm they fail, and committed on their own. Names start with the criterion ID, for example `CM-4.6:`.

| Layer | Approach | Covers |
|---|---|---|
| Finders, verdicts, and code lookup | Vitest examples, including letter case and spacing variants and exhaustive tables | Requirements 2.1, 3, 4.7, 5.6 |
| Suspicious rule | One exhaustive table test over every verdict combination (3 x 4 x 4) | Requirement 7.2, 7.3 |
| Safe Browsing and FCC clients | `vi.stubGlobal("fetch", ...)` with stubbed responses, plus fake timers for slow calls. Real test database for the cache. | Requirements 4, 5, 6 |
| Service and route | Real Postgres test database, stubbed `fetch` | Requirements 1, 2, 7, 8, 9, 10 |
| Screens | `renderScreen` with `vi.mock("@/lib/api")`, table-driven over every verdict | Requirements 11 and 12 |
| Source checks | Read `.env.example`, `README.md`, and source files | Requirements 13 and 14 |

Stubbed cases for each external client: success with a match, success with no match, network error, HTTP 500, unreadable body, a request that never finishes (fake timers jump past 3 seconds), a missing key (Safe Browsing only), a fresh cache hit, and a stale cache fallback.

- No test calls the real Google or FCC service. The last task is a manual check: with a real Safe Browsing key, run the dangerous-link sample and confirm it shows "flagged". It also looks up one number that appears in the FCC data (a real number from the newest records, not stored anywhere) with curl and confirms the response is a count above 0.
- The privacy checks run with a console spy on `log`, `info`, `warn`, `error`, and `debug`, and scan every row in every table for the message text.
- Existing tests that use `messageCheck` objects, `date`, or `fakeMessageCheck` are updated in the test step of the task that changes them.

## Correctness Properties

It is tested with fast-check, at least 100 iterations, and tagged `Feature: check-message, Property 1`. Only the privacy rule gets a property test. The finders, the verdict combiner, and the code lookup are covered by example and exhaustive-table tests. The rest of the criteria use the example, edge-case, and integration tests above.

### Property 1: Nothing from the message leaves the server except the links and the phone numbers

*For any* message text with embedded links and numbers, any code, and any stubbed service outcome (success, error, or timeout), every request sent to Safe Browsing contains only the links and fixed parameters, every request sent to the FCC contains only a formatted 10-digit number and fixed parameters, and neither the surrounding text nor the code appears in any request, any log call, the response body, or any stored row.

**Validates: Requirements 3.4, 5.4, 8.5, 9.1, 9.2, 9.3**

## Review fixes: design notes

- **Cache writes are best effort.** In both clients the verdict from the service is final. `put` runs after the request `try`, inside its own `try` that logs only a fixed label and the error name. A failed write never changes a verdict or fails a check.
- **Logging.** `withErrorHandling` logs `error.name` and `error.code` when it has one, as `console.error("Unexpected error", name, code)`. The same change serves the Security review item for the safe-send routes.
- **One table for verdict text.** `messageFindingText.ts` exports `LINK_FINDINGS` and `PHONE_FINDINGS`, each a record from verdict to `{ label, icon: "alert" | "info", sentence }` (or `null` for `no-links` and `no-numbers`). `describeLinkVerdict` and `describePhoneVerdict` read from the tables, and `MessageChecker.tsx` maps the `icon` key to a Tabler icon. There is no check-mark icon anywhere in a check result.
- **Own number.** `checkMessage` removes the digits of `BANK_PHONE_NUMBER` (from `src/lib/bank.ts`, a constant) from the found numbers before the FCC lookup.
- **Scam words.** `src/server/scamKeywords.ts` exports `SCAM_KEYWORDS` and `findScamKeywords(text)`. `pauseRule.ts` imports the same list. `checkMessage` returns `scamKeywords` with the result from `POST /api/message-checks` only. It is not saved, so `getMessageCheck` does not return it. `describeScamKeywords(keywords)` in `messageFindingText.ts` returns up to two notes: payment-method words (gift card, crypto, Bitcoin, iTunes) and rushing words (urgent, emergency). It returns nothing for an empty list. The notes never change `isSuspiciousResult`.
- **Match prompt.** For a `sent` code the result panel adds "Does your message match this one?" and "Someone could copy a real reference code onto a different message."
- **Demo number helper.** `src/server/reportedNumber.ts` exports `findReportedDemoNumber(fetchFn)`. It asks the FCC for `$select=caller_id_number,count(*)` where `ticket_created` is within 30 days and `caller_id_number` starts with a toll-free area code (800, 833, 844, 855, 866, 877, 888), grouped by number, ordered by count descending, limit 1. It imports nothing through the `@/` alias so Node can run it directly. `scripts/demoReportedNumber.ts` prints the number and an example message to the terminal and writes nothing. `package.json` gets `"demo:reported-number": "node scripts/demoReportedNumber.ts"`.
- **Live test.** `src/test/live-checks.test.ts` uses `describe.skipIf(process.env.RUN_LIVE_CHECKS !== "true")`. It calls the helper, posts a message with the number to the check route against the test database with the real network, and expects `reported`. A separate always-on test reads the file and confirms the skip guard is present.
