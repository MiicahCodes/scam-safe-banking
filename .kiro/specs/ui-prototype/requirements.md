# UI prototype — requirements

## Goal

A clickable prototype of the full Safe send and Check a message flows using fake in-memory data. No database. All navigation happens client-side. A reviewer can walk the entire flow from dashboard to payment sent (or held) and through Check a message.

---

## Design system

### UP-01
The app uses a Harborlight Bank Mantine theme. The theme defines navy as the primary colour, soft amber as the warning colour, 18px as the base font size, and large touch targets.

### UP-02
All interactive elements (buttons, links, inputs) must have a minimum height of 44px.

### UP-03
Body text must be at least 18px. Headings scale up from there.

### UP-04
Colour is never the only signal. Every state communicated by colour (warning, error, success) also uses an icon or text label.

### UP-05
All text meets WCAG AA contrast against its background.

### UP-06
Language is plain throughout. No jargon, no abbreviations without explanation. Copy is written in second person ("you", "your").

---

## Navigation and flow

### UP-07
The app opens directly on the Dashboard screen. No login screen.

### UP-08
From the Dashboard, the customer can navigate to Send money.

### UP-09
From the Dashboard, the customer can navigate to Check a message.

### UP-10
Submitting the Send money form with a low-risk payment (known payee, amount under $500, no scam keyword in memo) navigates directly to Payment sent.

### UP-11
Submitting the Send money form with a high-risk payment (new payee AND amount ≥ $500, or scam keyword in memo) navigates to Scam questions.

### UP-12
Completing Scam questions with no yes answers navigates to Payment sent.

### UP-13
Completing Scam questions with one or more yes answers navigates to Payment held.

### UP-14
On the Scam questions screen, answering yes to "Did someone contact you first?" reveals an inline offer to check that message. Accepting it opens the Check a message screen in the context of the current payment.

### UP-15
If a message is checked during the payment flow and is suspicious (no reference code, unrecognised code, or Safe Browsing flagged URL), the customer is taken to Payment held regardless of their other answers.

### UP-16
From Payment held, the customer can choose release anyway, cancel, or call the bank.

### UP-17
Choosing "release anyway" from Payment held after a suspicious message check shows a confirmation screen before the payment proceeds. The confirmation states that Harborlight has no record of sending that message.

### UP-18
Confirming release on the confirmation screen navigates to Payment sent.

### UP-19
Cancelling from Payment held navigates back to the Dashboard.

### UP-20
From Check a message, if the result is suspicious and the customer has a payment on hold, a "Cancel that payment" button is shown.

### UP-21
Every screen has a way to return to the Dashboard (nav link or back button).

---

## Fake data

### UP-22
The prototype uses hardcoded in-memory data. No API calls, no database.

### UP-23
Margaret's account shows a balance and at least three recent payments.

### UP-24
At least two known payees exist so the payment form can demonstrate both a known-payee flow and a new-payee flow.

### UP-25
The sent-message log contains at least three entries: one with a matching code, one with a known-bad URL, and one that is not in the log (to demonstrate all Check a message outcomes).

---

## Screens

### UP-26
**Dashboard** — shows Margaret's name, account balance, recent payments list, and a prominent "Send money" button and "Check a message" link.

### UP-27
**Send money** — form with payee (select or free text), amount (number input), memo (text input), and a submit button.

### UP-28
**Scam questions** — 3–5 yes/no questions. Each answer is a toggle or radio pair. A submit button is shown after all questions are answered. If "contacted first" is answered yes, an inline offer to check the message appears below that question.

### UP-29
**Payment held** — explains in plain language why the payment is held. Shows the three options: release anyway, cancel, call the bank. If the hold was triggered by a suspicious message check, the release-anyway path includes a confirmation step.

### UP-30
**Payment sent** — confirms the payment details. Link back to Dashboard.

### UP-31
**Check a message** — reference code input and message text area. Submit button. Shows results: code lookup result (sent / no record / no code entered), URL findings, phone findings. If result is suspicious: call-the-bank option and, if a payment is on hold, a cancel-payment button.
