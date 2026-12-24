# Implementation Plan

## Overview

Build the UI prototype from theme and fake data outward. Tests are written before the code they test. Each wave can proceed in parallel within the wave; later waves depend on earlier ones.

## Tasks

### 1. Design system and foundation

- [x] 1.1 Update `src/app/theme.ts` — add Harborlight color palette (navy `#1B3A5C`, amber `#E8A838`), 18px base font size, and `size="lg"` button default
  _Requirements: UP-01_
- [x] 1.2 Apply theme in `layout.tsx` via `MantineProvider`; set `mantineHtmlProps` on `<html>`; add AppShell header with Harborlight Bank wordmark and "Margaret Chen" name
  _Requirements: UP-01, UP-03_

### 2. Tests — fake data and decision logic

- [x] 2.1 Write unit tests for `fakeDecisions.ts` pause rule branches:
  - New payee + amount ≥ $500 → paused
  - Known payee + amount ≥ $500 → not paused
  - New payee + amount < $500 + no keyword → not paused
  - Each scam keyword in memo → paused
  - Non-keyword memo → not paused
  _Requirements: UP-06_
- [x] 2.2 Write unit tests for `fakeDecisions.ts` message check branches:
  - Code `HBL-2026-0892` → result "sent" with date "1 November 2026" and subject "Your statement is ready"
  - Code `HBL-2026-9999` → result "no-record"
  - Empty/absent code → result "no-code"
  - Message body containing the seeded bad URL → result "suspicious-url"
  - Message body with no bad URL and a known code → result "sent"
  _Requirements: UP-19, UP-25_
- [x] 2.3 Write unit tests for `validatePayment` in `src/lib/validatePayment.ts`:
  - Non-numeric amount → `{ field: "amount", message: "Please enter a valid amount." }`
  - Amount ≤ 0 → `{ field: "amount", message: "Please enter an amount greater than zero." }`
  - Amount > balance → `{ field: "amount", message: "You don't have enough in your account for this payment." }`
  - Blank payee → `{ field: "payee", message: "Please choose who you're paying." }`
  - Valid input → `null` (no error)
  _Requirements: UP-07, UP-08, UP-08a, UP-08b_

### 3. Fake data, decision logic, and validation

- [x] 3.1 Create `src/lib/prototypeData.ts` — fake payees (Water board, Dr Patel, Corner Deli), Margaret's balance ($12,450.00), three recent payments (all in 2026), sent-message log with `HBL-2026-0892` ("Your statement is ready", 1 November 2026) and one seeded bad URL entry; all codes in `HBL-YYYY-NNNN` format
  _Requirements: UP-23, UP-24, UP-25_
- [x] 3.2 Create `src/lib/validatePayment.ts` — pure function `validatePayment({ payee, amount, balanceCents })` returning a field + message error or null; confirm 2.3 tests pass
  _Requirements: UP-07, UP-08, UP-08a, UP-08b_
- [x] 3.3 Create `src/lib/fakeDecisions.ts` — `fakePauseRule` and `fakeMessageCheck` functions, header comment naming `src/server/pauseRule.ts` and `src/server/messageCheck.ts` as the eventual replacements; no other file contains this logic; confirm 2.1 and 2.2 tests pass
  _Requirements: UP-26_

### 4. State

- [x] 4.1 Create `src/lib/prototypeState.tsx` — React context providing `currentPayment`, `paymentStatus`, `holdReason`, `messageCheckResult`, and setters; wrap `layout.tsx` with the provider
  _Requirements: UP-13, UP-14, UP-16, UP-17_

### 5. Tests — navigation smoke tests

- [x] 5.1 Write navigation smoke tests (render + fire events, no real routing):
  - Low-risk flow: known payee, amount < $500, no keyword → reaches `/sent`
  - High-risk flow: new payee, amount ≥ $500 → reaches `/questions`
  - Keyword flow: memo contains "gift card" → reaches `/questions`
  - Questions all no → reaches `/sent`
  - Questions with one yes → reaches `/held`
  - Suspicious message + all no → reaches `/held` with reason "suspicious-message"
  - Guard: direct visit to `/questions` with no payment → redirects to `/send`
  - Guard: direct visit to `/held` with no payment → redirects to `/send`
  - Guard: direct visit to `/confirm-release` with no payment → redirects to `/send`
  _Requirements: UP-06, UP-08c, UP-09, UP-10, UP-11, UP-13_

### 6. Screens

- [x] 6.1 Dashboard (`/`) — balance, three recent payment rows with payee/date/amount, "Send money" primary button → `/send`, "Check a message" anchor → `/check`
  _Requirements: UP-03, UP-04, UP-24_
- [x] 6.2 Send money (`/send`) — payee `Select` with "Someone new" option, `TextInput` for new payee name (conditional), `NumberInput` for amount, `TextInput` for memo, inline field-level validation errors via `validatePayment`, `fakePauseRule` on submit
  _Requirements: UP-05, UP-06, UP-07, UP-08, UP-08a, UP-08b_
- [x] 6.3 Scam questions (`/questions`) — guard redirect to `/send` if no payment; four Yes/No questions as `SegmentedControl`; inline amber panel under Q1 when answered Yes with "Check the message" link; "Continue" button always enabled; clicking Continue with unanswered questions shows "Please answer each question" inline; on all-answered submit, routes per answers and messageCheckResult
  _Requirements: UP-08c, UP-09, UP-10, UP-11, UP-12, UP-13, UP-14_
- [x] 6.4 Payment held (`/held`) — guard redirect to `/send` if no payment; amber `Alert` with payee name and amount; suspicious-message variant text; "Release anyway" (→ `/confirm-release` or `/sent` per holdReason), "Cancel payment" (→ `/cancelled`), "Call us" button that reveals `1-800-555-0199` and "Or use the number on the back of your card."
  _Requirements: UP-08c, UP-15, UP-16, UP-17_
- [x] 6.5 Confirm release (`/confirm-release`) — guard redirect to `/send` if no payment; amber `Alert` stating no record of message; "Send the payment anyway" → `/sent`; "Cancel payment" → `/cancelled`; "Call us first" button that reveals `1-800-555-0199` and "Or use the number on the back of your card."
  _Requirements: UP-08c, UP-18_
- [x] 6.6 Payment sent (`/sent`) — `ThemeIcon` check, "Payment sent" heading, "Your payment of $[amount] to [payee] has been sent.", "Back to account" button → `/`
  _Requirements: UP-18b_
- [x] 6.7 Payment cancelled (`/cancelled`) — `ThemeIcon` (grey, ✕), "Payment cancelled" heading, "Payment cancelled — nothing was sent.", "Back to account" button → `/`; no payment details shown
  _Requirements: UP-17, UP-18a_
- [x] 6.8 Check a message (`/check`) — `TextInput` for reference code with helper text showing `HBL-YYYY-NNNN` format example (`HBL-2026-0892`); `Textarea` for message body; validation error for empty textarea; results section showing code verdict badge + text, URL findings; amber `Alert` for suspicious results showing `1-800-555-0199`, "Or use the number on the back of your card.", and "Call us" button; "Cancel my held payment" button visible only when a payment is held; clean-result note "If something still doesn't feel right, call us."
  _Requirements: UP-19, UP-20, UP-21, UP-22, UP-25_

### 7. Accessibility

- [ ] 7.1 Accessibility pass — run after the Review fixes in section 8. Verify every screen: body text ≥ 18px, primary button is most prominent, every input has a visible label, every coloured state indicator has a text or icon companion, focus order follows visual reading order; check the final colours with a contrast script
  _Requirements: UP-01, UP-02_

### 8. Review fixes

Findings from the prototype review. Each task gets its own commit.

- [x] 8.1 Add shared types in `src/types` (`payment.ts`, `messageCheck.ts`) and use them in `src/lib`, the pages, and the tests in place of the duplicated interfaces; split the message check result into `codeVerdict` and `linkVerdict` so a flagged link no longer overwrites the code verdict in state
  _Requirements: UP-19, UP-26_
- [ ] 8.2 Use US wording and dates in fake data, screens, and tests ("November 1, 2026", "Dec 10, 2026", "Dr. Patel", "automatic payment" instead of "direct debit")
  _Requirements: UP-24, UP-25_
- [ ] 8.3 Trim and upper-case the reference code before the lookup in `fakeMessageCheck`; add tests for " hbl-2026-0892 "
  _Requirements: UP-19, UP-25_
- [ ] 8.4 Make `fakePauseRule` return `{ decision, reasons }` with every reason that applies; update the pause rule tests and the Send money page
  _Requirements: UP-06, UP-26_
- [ ] 8.5 Show the pause reasons in plain language on the Scam questions screen
  _Requirements: UP-09a_
- [ ] 8.6 Inline message check on the Scam questions screen: create `src/components/MessageChecker.tsx` (reference code, "Paste the message here" box, "Check this message" button, inline result); show it under Q1 when the answer is Yes in place of the link to `/check`; keep the answers and check result in shared state; extract the hold decision into `fakeDecisions.ts` with unit tests; use `MessageChecker` on `/check` too
  _Requirements: UP-12, UP-13, UP-14_
- [ ] 8.7 Dashboard: replace the "← Check a message" link with a card below the balance card, with the line "Got a message that says it's from us? Check it here." and a "Check a message" button with no arrow
  _Requirements: UP-04_
- [ ] 8.8 Render tests with Testing Library: Q1 Yes shows the paste box; checking a suspicious message inline keeps the answers and Continue goes to `/held`; the three guards redirect to `/send`; remove the copied routing logic from `navigation-logic.test.ts`
  _Requirements: UP-08c, UP-12, UP-13_
- [ ] 8.9 Raise all text under 18px to 18px: replace `size="sm"` and `size="xs"` on `Text` and `Button`, and fix helper, error, and badge text from Mantine inputs
  _Requirements: UP-01_
- [ ] 8.10 Make secondary, error, and badge text pass 4.5:1: darker grey for dimmed text, a darker red, and badge colours chosen with a contrast check
  _Requirements: UP-02_

## Notes

Done means `npm run build`, `npm run lint`, and `npm test` all pass. A reviewer can click through:
- Dashboard → Send (low-risk) → Payment sent → Dashboard
- Dashboard → Send (high-risk) → Questions → Payment held → Release → Payment sent
- Dashboard → Send → Questions → Q1 yes → Check message (suspicious) → Payment held → Cancel → Payment cancelled → Dashboard
- Dashboard → Send → Questions → Q1 yes → Check message (suspicious) → Payment held → Release → Confirm release → Send anyway → Payment sent
- Dashboard → Check a message (all three code outcomes: `HBL-2026-0892`, `HBL-2026-9999`, no code)
- Direct visit to `/questions`, `/held`, `/confirm-release` with no payment → redirected to `/send`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["5.1"] },
    { "id": 5, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5", "6.6", "6.7", "6.8"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2", "8.3", "8.4"] },
    { "id": 8, "tasks": ["8.5"] },
    { "id": 9, "tasks": ["8.6", "8.7"] },
    { "id": 10, "tasks": ["8.8"] },
    { "id": 11, "tasks": ["8.9", "8.10"] },
    { "id": 12, "tasks": ["7.1"] }
  ]
}
```
