# Requirements Document

## Introduction

A clickable prototype of the full Safe send and Check a message flows using fake in-memory data. No database, no API calls, no real business logic. A reviewer can walk the entire flow from dashboard to payment sent (or held) and through Check a message.

The pause rule and message check logic are **not** implemented here. Those belong in the `safe-send` and `check-message` specs, built test-first in `src/server/`. This prototype uses a clearly-marked temporary fake for each decision point (see `src/lib/fakeDecisions.ts`).

## Glossary

| Term | Definition |
|---|---|
| System | The UI prototype Next.js application |
| Active payment | A payment in progress, stored in prototype state with a non-null `currentPayment` |
| Pause rule | The logic that decides whether to route a payment to the Scam questions screen |
| Fake decision | A hardcoded stand-in in `fakeDecisions.ts` that mimics a real server function |
| Suspicious message | A message whose fake check result is "no-record", "no-code", or "suspicious-url" |
| Hold reason | Why a payment was held: "questions" (yes answer) or "suspicious-message" |
| Reference code | A unique identifier on a Harborlight message, formatted `HBL-YYYY-NNNN` |

## Requirements

---

## Design system

### UP-01
**When** the app loads, **the system shall** apply the Harborlight Bank Mantine theme, with navy (`#1B3A5C`) as the primary colour, soft amber (`#E8A838`) as the warning colour, 18px base font size, and `size="lg"` as the default for buttons and inputs.

**Acceptance criteria:**
- Body text renders at 18px or larger on every screen.
- Secondary text (helper text, captions, header name) also renders at 18px or larger.
- Primary buttons render at 44px or taller.
- Every other interactive element (links and the Yes/No answer options) is also at least 44px tall.
- Alert titles and alert text render at 18px or larger.
- Warning states use amber paired with an icon or text label — never colour alone.

### UP-02
**When** a user views any screen, **the system shall** meet WCAG AA contrast for all text against its background.

**Acceptance criteria:**
- No text fails a WCAG AA contrast check against its direct background.
- Secondary (grey) text, error text, and badge text each meet a 4.5:1 contrast ratio.
- Placeholder text meets a 4.5:1 contrast ratio.
- The icon in an amber alert is dark, and meets a 3:1 contrast ratio against the alert background.

---

## Navigation

### UP-03
**When** the app opens, **the system shall** display the Dashboard screen. No login screen is shown.

**Acceptance criteria:**
- Navigating to `/` renders the Dashboard without a login prompt.

### UP-04
**When** a user is on the Dashboard, **the system shall** provide a "Send money" button that navigates to the Send money screen, and a "Check a message" card with a button that navigates to the Check a message screen.

**Acceptance criteria:**
- Clicking "Send money" navigates to `/send`.
- The "Check a message" card sits below the balance card and shows the line "Got a message that says it's from us? Check it here."
- The card has a "Check a message" button with no back arrow; clicking it navigates to `/check`.

### UP-05
**When** a user is on any screen other than the Dashboard, **the system shall** provide a visible link to return to the Dashboard.

**Acceptance criteria:**
- Every screen except the Dashboard has a back/home link that navigates to `/`.

---

## Send money form

### UP-06
**When** a user submits the Send money form with a valid payee, a positive amount within the available balance, and an optional memo, **the system shall** evaluate the temporary fake pause decision and navigate to either the Scam questions screen or the Payment sent screen accordingly.

**Acceptance criteria:**
- A known payee with amount < $500 and no keyword in memo navigates to `/sent`.
- A new payee with amount ≥ $500 navigates to `/questions`.
- A memo containing a scam keyword navigates to `/questions`.

### UP-07
**When** a user submits the Send money form with no payee selected, **the system shall** show a validation error and not navigate away.

**Acceptance criteria:**
- Submitting with payee blank shows an inline error: "Please choose who you're paying."
- The page does not navigate.

### UP-08
**When** a user submits the Send money form with an amount of zero or less, **the system shall** show a validation error and not navigate away.

**Acceptance criteria:**
- Submitting with amount ≤ 0 shows an inline error: "Please enter an amount greater than zero."
- The page does not navigate.

### UP-08a
**When** a user submits the Send money form with an amount that cannot be parsed as a number, **the system shall** show a validation error and not navigate away.

**Acceptance criteria:**
- Submitting with a non-numeric amount shows an inline error: "Please enter a valid amount."
- The page does not navigate.

### UP-08b
**When** a user submits the Send money form with an amount greater than the available balance, **the system shall** show a validation error and not navigate away.

**Acceptance criteria:**
- Submitting with amount > available balance shows an inline error: "You don't have enough in your account for this payment."
- The page does not navigate.

---

## Guard — flows requiring an active payment

### UP-08c
**When** a user navigates directly to `/questions`, `/held`, or `/confirm-release` with no payment in progress, **the system shall** redirect them to `/send`.

**Acceptance criteria:**
- Visiting `/questions` with no active payment redirects to `/send`.
- Visiting `/held` with no active payment redirects to `/send`.
- Visiting `/confirm-release` with no active payment redirects to `/send`.

---

## Scam questions

### UP-09
**When** the Scam questions screen is shown and not all questions have been answered, **the system shall** keep the Continue button enabled but show an inline validation message if the user tries to proceed.

**Acceptance criteria:**
- The "Continue" button is always enabled on the Scam questions screen.
- Clicking "Continue" before all questions are answered shows the message "Please answer each question" near the button without navigating away.
- Once all questions are answered, clicking "Continue" navigates normally.
- Each question's Yes/No options are named by the question text, so a screen reader announces the question with its options.

### UP-09a
**When** the Scam questions screen is shown, **the system shall** tell the user in plain language why the payment was paused.

**Acceptance criteria:**
- A new payee with amount ≥ $500 shows "You're paying someone new, and the amount is $500 or more."
- A memo containing a scam keyword shows a reason that names the keyword, for example: The note mentions "gift card".
- When both conditions apply, both reasons are shown.

### UP-10
**When** a user submits the Scam questions screen with no yes answers, **the system shall** navigate to the Payment sent screen.

**Acceptance criteria:**
- All questions answered no → navigates to `/sent`.

### UP-11
**When** a user submits the Scam questions screen with one or more yes answers, **the system shall** navigate to the Payment held screen.

**Acceptance criteria:**
- Any question answered yes → navigates to `/held`.

### UP-12
**When** a user answers yes to "Did someone contact you first?", **the system shall** reveal an inline offer to check that message, without navigating away from the Scam questions screen.

**Acceptance criteria:**
- Answering yes to Q1 shows the inline message check offer in place, below Q1.
- Answering no to Q1 hides or never shows the inline offer.
- Accepting the offer shows the reference code and message fields on the Scam questions screen, with no navigation.
- The check result appears below Q1 on the Scam questions screen.
- Answers already given stay selected after the check, because they are held in shared prototype state.
- After the check, "Continue" is still available on the same screen.

### UP-13
**When** a user accepts the inline offer and checks a message that the temporary fake marks as suspicious, **the system shall** navigate to the Payment held screen regardless of the other question answers.

**Acceptance criteria:**
- Fake-suspicious message + all other answers no → navigates to `/held`.
- Hold reason is recorded as "suspicious-message" in prototype state.

### UP-14
**When** a user checks a message that the temporary fake marks as not suspicious, **the system shall** keep evaluating the question answers as usual. A clean check does not release the payment: the check is only offered when the first answer is Yes, and any Yes holds the payment. The customer can still release it herself on the held screen.

**Acceptance criteria:**
- Fake-not-suspicious message + first answer yes, others no → navigates to `/held` with reason "questions".
- Fake-not-suspicious message + one answer yes → navigates to `/held` with reason "questions".
- Fake-not-suspicious message + all answers no (the first answer changed back to No) → navigates to `/sent`.

---

## Payment held

### UP-15
**When** the Payment held screen is shown, **the system shall** display the held payee name and amount, and offer three options: release anyway, cancel, call the bank.

**Acceptance criteria:**
- Payee and amount are visible.
- All three options are present.
- The "Call us" option shows the bank phone number (1-800-555-0199) and a note to use the number on the back of the card if different.

### UP-16
**When** the hold reason is "suspicious-message" and a user chooses "Release anyway", **the system shall** navigate to the Confirm release screen before completing the payment.

**Acceptance criteria:**
- Release anyway with reason=suspicious-message → navigates to `/confirm-release`.
- Release anyway with reason=questions → navigates directly to `/sent`.
- The held screen says what the check found: no record of the code, no reference code, or a flagged link. It says "we have no record" only when the code is not in our log.

### UP-17
**When** a user chooses "Cancel payment" on the Payment held screen, **the system shall** navigate to the Payment cancelled screen and clear the prototype payment state.

**Acceptance criteria:**
- Cancel → navigates to `/cancelled`.
- The Payment cancelled screen displays a brief message confirming nothing was sent.
- From the Payment cancelled screen, the user can return to the Dashboard.

---

## Confirm release

### UP-18
**When** the Confirm release screen is shown, **the system shall** state clearly what the message check found, and offer two options: send anyway, or cancel.

**Acceptance criteria:**
- The text says what was found: no record of the code, no reference code, or a flagged link.
- The text says "we have no record" only when the code is not in our log.
- "Send the payment anyway" navigates to `/sent`.
- "Cancel payment" navigates to `/cancelled` and clears state.
- The Confirm release screen also shows a "Call us first" option displaying the bank phone number (1-800-555-0199) and a note to use the number on the back of the card if different.

---

## Payment cancelled

### UP-18a
**When** a user arrives at the Payment cancelled screen, **the system shall** display a short confirmation that the payment was cancelled and nothing was sent, then offer a link back to the Dashboard.

**Acceptance criteria:**
- The screen shows the message "Payment cancelled — nothing was sent."
- A "Back to account" button navigates to `/`.
- The screen does not show payment details or any action to resume the payment.

---

## Payment sent

### UP-18b
**When** a user arrives at the Payment sent screen, **the system shall** display the payee name and amount of the payment that was sent.

**Acceptance criteria:**
- The Payment sent screen shows the payee name and formatted amount.
- The screen shows a "Back to account" button that navigates to `/`.

---

## Check a message

### UP-19
**When** a user submits the Check a message form with a reference code and message text, **the system shall** display a result for the reference code lookup and any URL findings from the temporary fake check.

**Acceptance criteria:**
- A reference code is trimmed and converted to upper case before the lookup, so " hbl-2026-0892 " matches HBL-2026-0892.
- A matching code shows "We sent this" with the date and subject.
- An unrecognised code shows "We have no record of this message."
- A missing code shows "No reference code — real Harborlight messages always include one."

### UP-20
**When** a user submits the Check a message form with no message text entered, **the system shall** show a validation error and not display results.

**Acceptance criteria:**
- Empty message textarea on submit shows: "Please paste the message you want to check."
- No results are shown.

### UP-21
**When** the Check a message result is suspicious (no code, unrecognised code, or fake-flagged URL), **the system shall** display a warning and a "Call us" button, and if a payment is currently on hold, also display a "Cancel my held payment" button.

**Acceptance criteria:**
- Suspicious result shows amber Alert with call-the-bank option.
- If prototype state has a held payment, "Cancel my held payment" is visible and cancels it.
- If no payment is on hold, that button is not shown.

### UP-22
**When** a result is not suspicious (matching code, no flagged URLs), **the system shall** not show a suspicious-result warning, but shall note that the absence of flags does not mean the message is safe.

**Acceptance criteria:**
- No amber Alert shown for a clean result.
- A note is shown: "If something still doesn't feel right, call us."

---

## Fake data

### UP-23
The prototype uses hardcoded in-memory data only. No API calls and no database reads or writes.

**Acceptance criteria:**
- The app renders correctly with no database connection and no env vars set.

### UP-24
Margaret's account shows a balance and at least three recent payments with payee name, date, and amount.

**Acceptance criteria:**
- Dashboard shows balance, and at least three payment rows.

### UP-25
The sent-message log contains exactly three sample entries that demonstrate the three Check a message outcomes. Reference codes use the format `HBL-YYYY-NNNN` (four-digit year, four-digit sequence). Sample messages use dates within 2026.

- **HBL-2026-0892** — a real message Harborlight sent ("Your statement is ready", November 1, 2026). Entering this code shows "We sent this."
- **HBL-2026-9999** — a code that is not in the log. Entering it shows "We have no record of this message."
- A message with no code at all — submitting without entering a code shows the no-code warning.

**Acceptance criteria:**
- Each of the three inputs above produces the correct result text.
- All reference codes in fake data follow the `HBL-YYYY-NNNN` format.
- Sample dates in the message log fall in 2026.
- All dates use US format (for example "November 1, 2026" or "Dec 10, 2026"), and all wording is US English.

### UP-26
The temporary fake decisions are isolated in `src/lib/fakeDecisions.ts`, clearly marked with a comment that they are placeholders to be replaced by `src/server/pauseRule.ts` and `src/server/messageCheck.ts` when those specs are implemented.

**Acceptance criteria:**
- `fakeDecisions.ts` exists and contains a header comment naming the two modules it will be replaced by.
- No other file contains pause rule or message check logic.
- Payment and message-check types are defined once in `src/types` and imported wherever they are used.
- The message check result keeps the code verdict and the link verdict as separate fields.
- The fake pause rule returns its decision together with the reasons for it.
