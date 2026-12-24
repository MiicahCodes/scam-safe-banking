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

- [x] 7.1 Accessibility pass (done after sections 8 and 9; its findings are the tasks in section 10) — Verify every screen: body text ≥ 18px, primary button is most prominent, every input has a visible label, every coloured state indicator has a text or icon companion, focus order follows visual reading order; check the final colours with a contrast script
  _Requirements: UP-01, UP-02_

### 8. Review fixes

Findings from the prototype review. Each fix has a test step and a code step. The test step commits a failing test on its own; the code step makes it pass and is committed separately (see `testing.md`). Each task gets its own commit. Tasks 8.1 and 8.2 were committed with their tests in one commit, before this rule.

- [x] 8.1 Add shared types in `src/types` (`payment.ts`, `messageCheck.ts`) and use them in `src/lib`, the pages, and the tests in place of the duplicated interfaces; split the message check result into `codeVerdict` and `linkVerdict` so a flagged link no longer overwrites the code verdict in state
  _Requirements: UP-19, UP-26_
- [x] 8.2 Use US wording and dates in fake data, screens, and tests ("November 1, 2026", "Dec 10, 2026", "Dr. Patel", "automatic payment" instead of "direct debit")
  _Requirements: UP-24, UP-25_
- [x] 8.3 Test: `fakeMessageCheck(" hbl-2026-0892 ", body)` should match the sent-message log; confirm it fails and commit the test
  _Requirements: UP-19, UP-25_
- [x] 8.4 Code: trim and upper-case the reference code before the lookup in `fakeMessageCheck`
  _Requirements: UP-19, UP-25_
- [x] 8.5 Test: `fakePauseRule` returns `{ decision, reasons }` with every reason that applies (new payee and amount, keyword, both, neither); update the existing pause rule tests to the new shape; add a stub that returns empty reasons so the build still compiles; confirm the reason tests fail and commit
  _Requirements: UP-06, UP-26_
- [x] 8.6 Code: return the reasons from `fakePauseRule`
  _Requirements: UP-06, UP-26_
- [x] 8.7 Test: set up render testing (jsdom helpers, Mantine and router test wrappers); render the Scam questions screen and expect the pause reasons in plain language; confirm it fails and commit
  _Requirements: UP-09a_
- [x] 8.8 Code: show the pause reasons on the Scam questions screen
  _Requirements: UP-09a_
- [x] 8.9 Test: on the Scam questions screen, Q1 Yes shows a "Paste the message here" box and a "Check this message" button with no link to `/check`; checking a suspicious message shows the result inline, keeps the answers selected, and Continue goes to `/held`; unit tests for the hold decision with a stub; confirm they fail and commit
  _Requirements: UP-12, UP-13, UP-14_
- [x] 8.10 Code: create `src/components/MessageChecker.tsx` (reference code, message box, "Check this message" button, inline result); show it under Q1 when the answer is Yes; keep the answers and check result in shared state; move the hold decision into `fakeDecisions.ts`; use `MessageChecker` on `/check` too
  _Requirements: UP-12, UP-13, UP-14_
- [x] 8.11 Test: the Dashboard shows a "Check a message" card below the balance card with the line "Got a message that says it's from us? Check it here." and a "Check a message" button with no arrow that links to `/check`; confirm it fails and commit
  _Requirements: UP-04_
- [x] 8.12 Code: replace the "← Check a message" link with the card
  _Requirements: UP-04_
- [x] 8.13 Test: render tests that `/questions`, `/held`, and `/confirm-release` redirect to `/send` with no payment in progress; remove the copied routing logic from `navigation-logic.test.ts`. These guards already work, so the tests cannot fail first; show each can fail by removing its guard temporarily, then restore and commit
  _Requirements: UP-08c_
- [x] 8.14 Test: render each screen and expect no `Text`, `Button`, or `Badge` at size `sm` or `xs`, and the Mantine input helper and error text set to 18px in the theme; confirm it fails and commit
  _Requirements: UP-01_
- [x] 8.15 Code: raise text under 18px to 18px
  _Requirements: UP-01_
- [x] 8.16 Test: the secondary text, error text, and badge colors each have a 4.5:1 contrast ratio against white; export the current colors from the theme so the test compiles; confirm it fails and commit
  _Requirements: UP-02_
- [x] 8.17 Code: darker grey for secondary text, a darker red for errors, and badge colors that pass 4.5:1
  _Requirements: UP-02_

### 9. Refactor

Move repeated code into shared places so pages only read state and arrange components. These tasks must not change anything on screen, so the existing tests stay green after each one. A refactor keeps behavior, so its tests describe what already works and cannot fail first (see `testing.md`); for a new component, the render test is written before the component and run once to see it fail on the missing module. Any new component gets a render test. Each task gets its own commit. Do these after the review fixes in section 8.

- [x] 9.1 Move `formatCents` into `src/lib/format.ts` with unit tests, and use it in every page that formats money (dashboard, held, sent)
  _Requirements: UP-24, UP-15, UP-18b_
- [x] 9.2 Put the bank phone number in one shared constant in `src/lib/bank.ts` and use it in the held, confirm-release, and check screens
  _Requirements: UP-15, UP-18, UP-21_
- [x] 9.3 Create a `useRequirePayment` hook in `src/lib` that redirects to `/send` when no payment is in progress and returns the payment; use it in the questions, held, and confirm-release pages
  _Requirements: UP-08c_
- [x] 9.4 Create `src/components/CallUsCard.tsx` with a render test and use it on the held, confirm-release, and check screens
  _Requirements: UP-15, UP-18, UP-21_
- [x] 9.5 Create `src/components/ResultScreen.tsx` with a render test and use it for the Payment sent and Payment cancelled screens
  _Requirements: UP-17, UP-18a, UP-18b_
- [x] 9.6 Create `src/components/YesNoQuestion.tsx` with a render test and use it for the four scam questions
  _Requirements: UP-09, UP-12_
- [x] 9.7 Move the remaining handlers out of the pages (release, cancel, send money submit, continue after the questions) into hooks in `src/lib`, so each page only reads state and arranges components
  _Requirements: UP-06, UP-16, UP-17, UP-26_
- [x] 9.8 Update `.kiro/steering/structure.md` to say what goes in `app`, `components`, `lib`, `types`, `server`, and `test`, and update the file layout in `design.md`
  _Requirements: UP-26_

### 10. Accessibility findings

Found in the 7.1 pass. Each fix has a test step and a code step, committed separately.

- [x] 10.1 Test: the Yes/No options on the Scam questions screen are at least 44px tall and use 18px text; confirm it fails and commit
  _Requirements: UP-01_
- [x] 10.2 Code: make the Yes/No control larger
  _Requirements: UP-01_
- [x] 10.3 Test: alert titles and alert text on the held, confirm-release, questions, and check screens are 18px; confirm it fails and commit
  _Requirements: UP-01_
- [x] 10.4 Code: set the alert title and message size in the theme
  _Requirements: UP-01_
- [x] 10.5 Test: the "Back to account" links on Send money and Check a message are at least 44px tall; confirm it fails and commit
  _Requirements: UP-01, UP-05_
- [x] 10.6 Code: give back links a 44px minimum height
  _Requirements: UP-01, UP-05_
- [x] 10.7 Test: each Yes/No group is named by its question text for screen readers; confirm it fails and commit
  _Requirements: UP-09_
- [x] 10.8 Code: name each Yes/No group with its question
  _Requirements: UP-09_
- [x] 10.9 Test: the icon in an amber alert is dark and passes 3:1 against the alert background; confirm it fails and commit
  _Requirements: UP-02_
- [x] 10.10 Code: use a dark icon color in amber alerts
  _Requirements: UP-02_
- [x] 10.11 Test: placeholder text passes 4.5:1 on white; confirm it fails and commit
  _Requirements: UP-02_
- [x] 10.12 Code: set a darker placeholder color in the theme
  _Requirements: UP-02_

### 11. Review findings

Found by running `#code-review` (`.kiro/steering/code-review.md`) on the ui-prototype code. Each fix has a test step and a code step, committed separately (see `testing.md`). Do not start these until asked. Tasks 11.7 and 11.8 overlap with 10.3, 10.4, 10.9, and 10.10, which also change alert settings; do them together so alerts end up with one place for their styles.

Open question 1, stale check result: a customer answers Yes to the first question, checks a message, then changes the answer back to No. The stored result still holds the payment as "suspicious message". The same result also stays on screen when she leaves the questions and comes back, while the reference code and message boxes are empty. Should changing the answer to No clear the result, or should the result stay until a new payment starts? This is not a task until it is decided.

Open question 2, fixed balance: after a payment is sent, the balance and recent payments on the Dashboard do not change. UP-23 and UP-24 say the data is fixed. Should the demo show the new payment and balance?

Open question 3, tappable number: the number in the held and confirm-release cards is plain text. Should it be a `tel:` link too, as 11.2 does for the button in the check result?

- [x] 11.1 Test: the "Call us" button in the suspicious-result alert is a link to the bank number (role link, href `tel:` plus the digits of `BANK_PHONE_NUMBER`); confirm it fails and commit
  _Requirements: UP-21_
- [x] 11.2 Code: make "Call us" a `tel:` link built from `BANK_PHONE_NUMBER` in `src/lib/bank.ts`
  _Requirements: UP-21_
- [ ] 11.3 Test: "Cancel my held payment" (on `/check` and in the inline check) goes to `/cancelled`, clears the payment, and the guarded screens then send the user to `/send`; confirm it fails and commit
  _Requirements: UP-17, UP-21_
- [ ] 11.4 Code: use `cancel` from `usePaymentActions` in `MessageChecker` and remove its set-cancelled-then-clear handler, which changed nothing the user could see
  _Requirements: UP-17, UP-21_
- [x] 11.5 Test: the held and confirm-release screens say what was found. A real code with a flagged link names the link and does not say "no record"; no code names the missing code; a code with no record says "no record". Add an initial check result to the test helper so the screens can start from each case; confirm it fails and commit
  _Requirements: UP-16, UP-18_
- [x] 11.6 Code: pick the held and confirm-release text from the stored check result; update UP-16, UP-18, and the matching line in `product.md` so "no record of sending that message" is only used when it is true
  _Requirements: UP-16, UP-18_
- [x] 11.7 Test: alert title and message colors come from the theme, no screen sets alert colors itself (a source scan, like `bank.test.ts`), and the alert icon size is the same on all four alerts; confirm it fails and commit
  _Requirements: UP-01, UP-02_
- [x] 11.8 Code: set the amber alert styles once in `theme.ts` and remove the copies from the held, confirm-release, questions, and `MessageChecker` alerts
  _Requirements: UP-01, UP-02_
- [x] 11.9 Test: no `Badge` sets an inline color; badge colors come from the theme; the badge contrast test reads the theme colors and still requires 4.5:1; confirm it fails and commit
  _Requirements: UP-02_
- [x] 11.10 Code: define the badge colors in the theme and remove `style={BADGE_COLORS...}` from the badges
  _Requirements: UP-02_
- [ ] 11.11 Test: the inline check shows under the "contacted first" question even when that question is not first in the list, and the answers are stored by question id, not position; confirm it fails and commit
  _Requirements: UP-12, UP-13_
- [ ] 11.12 Code: give each question a stable id and a named constant for the contacted-first question, key the answers by id, and update `useScamQuestions` and `fakeHoldDecision`
  _Requirements: UP-12, UP-13_
- [x] 11.13 Test: the Dashboard greeting does not say "Good morning" in the afternoon or evening; confirm it fails and commit
  _Requirements: UP-03_
- [x] 11.14 Code: use a greeting that is right at any time, such as "Welcome back, Margaret", unless you prefer one that follows the time of day
  _Requirements: UP-03_
- [x] 11.15 Test: after a payment is sent or cancelled, `/questions`, `/held`, and `/confirm-release` send the user back to `/send`, while `/sent` still shows the payee and amount; confirm it fails and commit
  _Requirements: UP-08c, UP-18b_
- [ ] 11.16 Code: stop treating a finished payment as in progress, in `useRequirePayment` or by clearing it, and keep what `/sent` needs to show
  _Requirements: UP-08c, UP-18b_
- [x] 11.17 Test: the $500 limit is one named constant and the pause reason text is built from it (change the constant in the test and the text changes); confirm it fails and commit
  _Requirements: UP-06, UP-09a_
- [x] 11.18 Code: add `LARGE_NEW_PAYEE_AMOUNT_CENTS` in `src/lib/limits.ts`, use it in `fakePauseRule`, and build the reason text with `formatCents`
  _Requirements: UP-06, UP-09a_
- [x] 11.19 Test: render tests for `/check` that no test covers today: the text for each code result, the flagged link text, the warning alert for a suspicious result, the clean-result note with no alert, the cancel button shown only while a payment is held, and the empty message error. These describe behavior that already works, so they cannot fail first; show each can fail by breaking the code temporarily, then restore it and commit
  _Requirements: UP-19, UP-20, UP-21, UP-22_
- [ ] 11.20 Test: a `useMessageChecker` hook shows the empty message error, stores a result after a check, and cancels a held payment; confirm it fails on the missing module and commit
  _Requirements: UP-19, UP-20, UP-21_
- [ ] 11.21 Code: move the form state, validation, and handlers out of `MessageChecker` into `src/lib/useMessageChecker.ts`, so the component only reads state and renders
  _Requirements: UP-19, UP-20, UP-21_
- [x] 11.22 Test: move the duplicated `answer` helper from the two questions test files into `src/test`. This is a refactor of tests, so the existing tests stay green and there is no failing step
  _Requirements: UP-09, UP-12_

### 12. State review findings

Found by running `#code-review` on `src/lib/prototypeState.tsx` and the code that uses it. Each fix has a test step and a code step, committed separately (see `testing.md`).

Shared state group. Tasks 12.1, 12.2, 12.3, 12.4, 12.5, 11.3, 11.4, 11.11, 11.12, 11.15, and 11.16 all change the shared state, so they are done together, in this order, after the other tasks in sections 10 and 11. First 12.1, so the reset tests protect the refactor. Then 12.4 and 12.5, so leaving a screen does not trigger a second redirect (this changes the same guard that 11.15 and 11.16 build on). Then 11.15 and 11.16, so a finished payment is no longer in progress. Then 11.3 and 11.4, so the cancel button goes to `/cancelled` (11.3 is the test step for 11.4). Then 11.11 and 11.12, so answers are keyed by question id (11.11 is the test step for 11.12). Last 12.2 and 12.3, to replace the raw setters with actions. Tasks 11.20 and 11.21 also use the cancel action, so they come after this group. Run all tests after every commit in the group.

- [x] 12.1 Test: a probe component shows that `startPayment` and `clearPayment` reset the payment, status, hold reason, answers, and check result, and that a second payment starts with no old answers or check result. These describe behavior that already works, so they cannot fail first; show each can fail by removing a reset, then restore it and commit
  _Requirements: UP-12, UP-17_
- [ ] 12.2 Test: after "Release anyway" or "Send the payment anyway" the hold reason is cleared, and a held payment always has its status and hold reason set together; confirm it fails and commit
  _Requirements: UP-16, UP-17_
- [ ] 12.3 Code: replace the raw `setCurrentPayment`, `setPaymentStatus`, and `setHoldReason` on the context with actions (`holdPayment(reason)`, `finishPayment()`, `startPayment`, `clearPayment`); build `startPayment` from `clearPayment`; drop status values that nothing reads
  _Requirements: UP-16, UP-17_
- [x] 12.4 Test: after "Cancel payment" on the held and confirm-release screens, the only navigation is to `/cancelled`; the guard must not also send the user to `/send`. Also after "Release anyway", "Send the payment anyway", and Continue with all answers No. Found while writing 11.15: today `push("/cancelled")` is followed by `replace("/send")`, so the customer most likely ends up on `/send`; confirm it fails and commit
  _Requirements: UP-17, UP-18, UP-08c_
- [x] 12.5 Code: make `useRequirePayment` check for a payment only when the screen opens, not every time the state changes, so clearing the payment while leaving a screen does not trigger a second redirect
  _Requirements: UP-17, UP-18, UP-08c_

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
    { "id": 7, "tasks": ["8.2"] },
    { "id": 8, "tasks": ["8.3"] },
    { "id": 9, "tasks": ["8.4"] },
    { "id": 10, "tasks": ["8.5"] },
    { "id": 11, "tasks": ["8.6"] },
    { "id": 12, "tasks": ["8.7"] },
    { "id": 13, "tasks": ["8.8"] },
    { "id": 14, "tasks": ["8.9"] },
    { "id": 15, "tasks": ["8.10"] },
    { "id": 16, "tasks": ["8.11"] },
    { "id": 17, "tasks": ["8.12"] },
    { "id": 18, "tasks": ["8.13"] },
    { "id": 19, "tasks": ["8.14"] },
    { "id": 20, "tasks": ["8.15"] },
    { "id": 21, "tasks": ["8.16"] },
    { "id": 22, "tasks": ["8.17"] },
    { "id": 23, "tasks": ["9.1"] },
    { "id": 24, "tasks": ["9.2"] },
    { "id": 25, "tasks": ["9.3"] },
    { "id": 26, "tasks": ["9.4"] },
    { "id": 27, "tasks": ["9.5"] },
    { "id": 28, "tasks": ["9.6"] },
    { "id": 29, "tasks": ["9.7"] },
    { "id": 30, "tasks": ["9.8"] },
    { "id": 31, "tasks": ["7.1"] },
    { "id": 32, "tasks": ["10.1"] },
    { "id": 33, "tasks": ["10.2"] },
    { "id": 34, "tasks": ["10.3"] },
    { "id": 35, "tasks": ["10.4"] },
    { "id": 36, "tasks": ["10.5"] },
    { "id": 37, "tasks": ["10.6"] },
    { "id": 38, "tasks": ["10.7"] },
    { "id": 39, "tasks": ["10.8"] },
    { "id": 40, "tasks": ["10.9"] },
    { "id": 41, "tasks": ["10.10"] },
    { "id": 42, "tasks": ["10.11"] },
    { "id": 43, "tasks": ["10.12"] },
    { "id": 44, "tasks": ["11.1"] },
    { "id": 45, "tasks": ["11.2"] },
    { "id": 46, "tasks": ["11.5"] },
    { "id": 47, "tasks": ["11.6"] },
    { "id": 48, "tasks": ["11.7"] },
    { "id": 49, "tasks": ["11.8"] },
    { "id": 50, "tasks": ["11.9"] },
    { "id": 51, "tasks": ["11.10"] },
    { "id": 52, "tasks": ["11.13"] },
    { "id": 53, "tasks": ["11.14"] },
    { "id": 54, "tasks": ["11.17"] },
    { "id": 55, "tasks": ["11.18"] },
    { "id": 56, "tasks": ["11.19"] },
    { "id": 57, "tasks": ["11.22"] },
    { "id": 58, "tasks": ["12.1"] },
    { "id": 59, "tasks": ["12.4"] },
    { "id": 60, "tasks": ["12.5"] },
    { "id": 61, "tasks": ["11.15"] },
    { "id": 62, "tasks": ["11.16"] },
    { "id": 63, "tasks": ["11.3"] },
    { "id": 64, "tasks": ["11.4"] },
    { "id": 65, "tasks": ["11.11"] },
    { "id": 66, "tasks": ["11.12"] },
    { "id": 67, "tasks": ["12.2"] },
    { "id": 68, "tasks": ["12.3"] },
    { "id": 69, "tasks": ["11.20"] },
    { "id": 70, "tasks": ["11.21"] }
  ]
}
```
