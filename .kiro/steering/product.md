# Product context

## What this is

A prototype of two scam-protection features inside Harborlight Bank's online banking. The bank is **Harborlight Bank**. All accounts, customers, and transactions are fictional — no real money moves. The app labels itself clearly as a demo.

Full plan: `docs/plan.md`.

## User

**Margaret Chen** — a retired Harborlight Bank customer. She uses online banking cautiously but can't tell a real bank message from a scam, and has nothing that makes her pause before money leaves.

The demo opens directly on Margaret's account. No login, no authentication.

## Feature 1 — Safe send (primary)

Pauses risky payments and asks Margaret plain-language yes/no scam questions before money leaves.

**Pause rule — a payment is paused if either:**

1. New payee AND amount ≥ $500 (new = never paid before).
2. Memo contains a scam keyword: gift card, crypto, Bitcoin, urgent, emergency, iTunes.

> Keywords are a weak signal — scammers often tell victims what to write. The questions are the main protection; the rule decides when to ask them.

**Questions:** 3–5 plain-language yes/no questions (contacted first, urgency, secrecy, gift cards/crypto). No free-text note field.

**Linking to Check a message:** if Margaret answers yes to "Did someone contact you first?", she is offered the option to check that message inline, without leaving the payment flow. If the message is suspicious, the payment is kept on hold regardless of her other answers. Scammers coach people on what to say, but cannot fake a valid reference code.

**What counts as suspicious:** no reference code present, a code not in Harborlight's sent-message log, or a URL flagged as dangerous by Safe Browsing. An unflagged URL or a phone number in the FCC complaints data alone does not count.

**Outcomes:**
- No warning signs → payment proceeds.
- One or more warning signs → payment held.
- Message checked and suspicious → payment kept on hold regardless of other answers.

Options on a held payment: release anyway, cancel, call the bank. The customer always has the final say. If she releases anyway after a suspicious message check, she sees one confirmation first — saying what the check found, such as that Harborlight has no record of sending that message — before the payment goes through.

## Feature 2 — Check a message (secondary — cut if time runs short)

Margaret enters a reference code from a suspicious message; the app looks it up in Harborlight's sent-message log.

- **We sent this** — code matches her log (date and subject shown).
- **We have no record of this** — code not in her log.

Every real Harborlight message includes a reference code. A message with no code is itself a warning sign — the app notes this.

Additional signals only (not the core verdict): URL check via Google Safe Browsing; phone number check, looked up by number in the FCC consumer complaints data (unverified).

**Linking back to Safe send:** if the result looks like a scam, the results screen shows a way to call the bank, and if Margaret has a payment on hold she can cancel it directly from this screen.

**The app never says a message is "safe."** It reports what it found.

## Deferred

- Spanish translation — cut for time; key screens first if time allows.
- Sign-in / authentication — not needed.
- Automatic hold expiry — not needed for the prototype.
- Check a message — built only if time allows after Safe send is complete.
- Remember checked messages to catch later payments — if a message is flagged, store it and auto-hold payments referencing the same contact. Useful in production; not needed for the prototype.

## Accessibility

Every screen: minimum 16px body text (prefer 18px), WCAG AA contrast, plain language, 44px tap targets, never colour-only signals.

## Tone and copy

- Calm and direct. No alarm language. No jargon.
- Never say "safe." Say what was found and what it means.
- Use "you" — write for Margaret, not about her.

## External APIs

| API | Purpose | Notes | Fallback |
|---|---|---|---|
| Google Safe Browsing | URL checks (Check a message) | Free tier = non-commercial only; production would use Web Risk | "Could not check" — never fail the request |
| FCC consumer complaints data | Phone checks (Check a message) | Looked up by number. Unverified complaint data, updated daily, no key needed | "Could not check" — never fail the request |

Cache results in the database. Serve cached value when API is unavailable.

## Requirement ID prefixes

| Spec | Prefix |
|---|---|
| Safe send | `SS-` |
| Check a message | `CM-` |
| Polish and docs | `PD-` |
