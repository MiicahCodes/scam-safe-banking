# Product plan — Harborlight Bank scam protection

## Problem

Older bank customers use online banking, but they can't reliably tell a real bank message from a scam. When they receive a suspicious message or are pressured to make a payment, there is nothing in the app that makes them pause and check before money leaves their account.

The scale is real: the FBI IC3 2023 Elder Fraud Report recorded over $3.4 billion in reported losses for people over 60, with investment fraud and tech support scams the leading categories (https://www.ic3.gov/Media/PDF/AnnualReport/2023_IC3ElderFraudReport.pdf). Common scam signals — urgency, secrecy, payment by gift card or crypto — are well-documented by the FTC and CFPB.

## User

Margaret Chen, a retired customer of Harborlight Bank. She uses online banking cautiously. She recognises that scams happen but finds it hard to tell a real bank message from a fake one, and she has no way to pause and double-check before she pays.

## Product

A prototype of two scam-protection features inside Harborlight Bank's online banking. The bank and all account data are fictional — no real money moves. The app labels itself clearly as a demo.

---

## Features

### 1. Safe send (primary — in scope)

When Margaret makes a payment, the app checks whether it looks risky. If it does, the payment is paused and she is asked plain-language questions about scam warning signs before the money leaves.

**Pause rule — a payment is paused if either condition is true:**

1. **New payee AND amount ≥ $500.** New means Margaret has not paid this payee before. The amount floor prevents the check from firing on small routine payments to new people.
2. **Memo contains a scam keyword** (gift card, crypto, Bitcoin, urgent, emergency, iTunes) — regardless of amount or payee.

> **Why keywords are a weak signal:** scammers often instruct victims on exactly what to write in the memo, so a clean memo does not mean the payment is safe. Keywords decide when to ask questions; the questions are the main protection — they surface warning signs the customer may not have noticed.

**Scam questions:**

3–5 plain-language yes/no questions covering the standard warning signs:
- Did someone contact you first asking you to make this payment?
- Is someone pressuring you to pay quickly?
- Did someone ask you to keep this payment secret?
- Were you asked to buy gift cards or crypto and share the codes?

No free-text note field — yes/no only keeps the interaction simple and focused.

**Linking Safe send to Check a message:**

If Margaret answers yes to "Did someone contact you first?", she is offered the option to check that message right there, without leaving the payment flow. This is the most natural moment to use Check a message — the question surfaces the exact scenario it is designed for.

If Margaret checks the message and it is suspicious, the payment is kept on hold regardless of her other answers. Scammers coach people on what to say, but they cannot fake a valid reference code from Harborlight's log. A clean set of answers is not enough to release the payment when the message itself is suspicious.

**What counts as a suspicious message:**
- No reference code present in the message.
- A reference code is present but is not in Harborlight's sent-message log.
- A URL in the message is flagged as dangerous by Safe Browsing.

An unflagged URL or a phone number found in the FCC complaints data does not on its own count as suspicious — these signals are reported but do not trigger a hold.

**Outcomes:**

| Situation | Outcome |
|---|---|
| No warning signs in questions | Payment proceeds |
| One or more warning signs in questions | Payment held |
| Message checked and is suspicious | Payment kept on hold regardless of other answers |

Held payments stay held until the customer acts. No automatic expiry in the prototype. Options: release anyway, cancel, or call the bank.

The customer always has the final say. If she chooses "release anyway" after a suspicious message check, she is shown one confirmation screen first — stating that Harborlight has no record of sending that message — before the payment goes through. This is not a block; it is a last moment to reconsider.

**How we would measure success in a real bank:**
- Rate of held payments that are subsequently cancelled (genuine scam catches).
- Rate of held payments that are released anyway (potential false alarms or confident customers).
- Rate of payments that trigger the check vs. pass through (calibrating the rule sensitivity).
- Customer service contacts about held payments (friction indicator).

---

### 2. Check a message (secondary — cut if time runs short)

Margaret can enter a reference code from a suspicious message — a text, email, or letter claiming to be from Harborlight — and the app looks it up in Harborlight's log of messages actually sent to her account.

**Core mechanic — the sent-message log:**

Harborlight keeps a record of every message it sends Margaret, each with a unique reference code. Every real Harborlight message includes one. When Margaret enters a code, the app looks it up and reports:
- **We sent this** — the code matches a message in her log, with the date and subject shown.
- **We have no record of this** — the code is not in her log; the message did not come from Harborlight.

A message that contains no reference code at all is itself a warning sign — the app notes this explicitly.

This is the only honest way to answer "did the bank send this?" — matching against what the bank actually recorded. Checking sender IDs or email domains does not work reliably (they can be spoofed) so sender ID checking is not included.

**Additional signals:**

As supporting checks only (not the core verdict):
- URLs in the message are checked against Google Safe Browsing. Result: flagged, not flagged (not the same as safe), or could not check.
- Phone numbers are looked up in the FCC consumer complaints data (unverified). Result: reported suspicious, not in the database (not the same as safe), or could not check.

**What the app reports:**

The app never says a message is "safe." It reports what it found. If the reference code matches, it confirms the message was sent. If nothing is flagged by the additional checks, it still notes that some scam messages contain no detectable links or numbers.

**Linking Check a message back to Safe send:**

If the result looks like a scam, the results screen prominently shows a way to call Harborlight Bank. If Margaret has a payment currently on hold, she can cancel it directly from this screen — she does not need to navigate back to the payment flow. This matters because she may have arrived at Check a message from Safe send mid-flow, or she may check a message independently after already being targeted.

**Demo and testing:**

Pre-loaded example messages — one that matches the sent-message log, one with a known-bad URL, one whose code is not in the log — let reviewers see all outcomes without real messages.

---

## What is deferred

| Item | Why deferred |
|---|---|
| Spanish translation | Genuinely valuable for the user group; cut for time. Add key screens first if time allows. |
| Sign-in / authentication | One sample customer (Margaret). Demo opens directly on her account. |
| Multiple customers or accounts | Not needed to demonstrate the core features. |
| Automatic hold expiry | Useful in production; not needed for the demo. |
| Remember checked messages to catch later payments | If a message is flagged as suspicious, the app could store it and automatically hold payments that reference the same contact. Useful in production but not needed for the prototype. |

---

## Screens (Safe send)

1. **Dashboard** — Margaret's account summary and recent transactions. Entry point for the demo.
2. **New payment form** — payee, amount, memo.
3. **Scam check questions** — shown when the pause rule fires. Plain-language yes/no questions. If she answers yes to "Did someone contact you first?", an inline option to check that message appears.
4. **Payment held** — shown when one or more warning signs are present, or when a message check flags the payment. Three options: release, cancel, call.
5. **Payment sent** — confirmation when no warning signs are found, or when the customer releases a hold.

## Screens (Check a message, if built)

6. **Check a message** — reference code entry, paste area for the message text.
7. **Results** — log lookup result (sent / no record), plus any URL/phone findings. If result looks like a scam: call bank option, and cancel held payment button if one exists.

---

## Accessibility

Target users are older adults. Every screen must:
- Use large, readable text (minimum 16px body, prefer 18px).
- Meet WCAG AA contrast ratios.
- Use plain language — no jargon, no unexplained abbreviations.
- Have generous tap/click targets (minimum 44px).
- Never use colour as the only signal (colour-blind users).

Mantine's theme is configured with these constraints from the start.

---

## External APIs

| API | Used for | Notes | Fallback |
|---|---|---|---|
| Google Safe Browsing | URL check in Check a message | Free tier is non-commercial use only. A real bank would use Google Web Risk (commercial). | Report "could not check" — never fail the request |
| FCC consumer complaints data | Phone number check in Check a message | Complaint data looked up by number, unverified, not a scam registry. | Report "could not check" — never fail the request |

API results are cached in the database after the first call. The cached value is served when the API is unavailable.

---

## Hosting and infrastructure

- **Web:** Vercel (deploys from `main`; preview URLs on PRs).
- **Database:** Neon (serverless Postgres; free tier; connection string in Vercel env vars).
- **Local:** Docker Compose runs Postgres on port 5433. `npm run dev` starts the app at `http://localhost:3000`.

---

## Data model (outline)

- **Customer** — one row (Margaret). No passwords.
- **Payee** — known payees for Margaret; `firstPaidAt` determines "new".
- **Transaction** — payment attempts, status (pending / held / sent / cancelled), risk signals recorded.
- **RiskAssessment** — which rule fired, questions asked, answers given.
- **SentMessage** — log of messages Harborlight sent Margaret, each with a unique reference code. (Check a message only.)
- **MessageCheck** — pasted text, reference code entered, findings, timestamps. (Check a message only.)
- **ApiCache** — cached Safe Browsing and FCC results keyed by URL/phone.

---

## Spec breakdown

| Spec | Contents | Priority |
|---|---|---|
| `safe-send` | Pause rule, scam questions, inline message check offer, outcomes, held payment flow | P1 |
| `check-message` | Reference code lookup, URL/phone checks, results display, cancel held payment from results | P2 — cut if time runs short |

Each spec gets `requirements.md`, `design.md`, and `tasks.md` with requirement IDs (`SS-xx`, `CM-xx`).

---

## Build order

1. **Harborlight theme and dashboard** — Mantine theme, Margaret's account, recent transactions. Gets the demo entry point working and validates the accessibility setup.
2. **Payment form and low-risk flow** — new payment, known payee, amount under threshold. Payment completes without triggering the check.
3. **Pause rule and scam questions** — trigger on new payee ≥ $500 or keyword; show questions; proceed on no warning signs.
4. **Hold flow** — one or more yes answers holds the payment; show options; release or cancel.
5. **Check a message** (if time allows) — sent-message log, reference code lookup, URL/phone checks, cancel held payment from results.
6. **Link Safe send → Check a message** (if time allows) — inline offer to check a message when "contacted first" is yes; keep payment on hold if message is suspicious.

---

## Success criteria for the demo

- A reviewer can walk through a full Safe send flow: low-risk payment passes through; high-risk payment triggers questions; a yes answer holds the payment.
- The pause rule fires correctly and does not trigger on clearly normal payments.
- The UI reads naturally for an older customer — plain language, no jargon.
- Build, lint, and all tests pass.
- The app runs locally with `cp .env.example .env && docker compose up -d && npm run db:push && npm run dev`.
- The README explains the demo and the product decisions clearly.
