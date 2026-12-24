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

**Outcomes:**
- No warning signs → payment proceeds.
- One or more warning signs → payment held. Options: release anyway, cancel, call the bank.

The customer always has the final say. We never silently block a payment.

## Feature 2 — Check a message (secondary — cut if time runs short)

Margaret enters a reference code from a suspicious message; the app looks it up in Harborlight's sent-message log.

- **We sent this** — code matches her log (date and subject shown).
- **We have no record of this** — code not in her log.

Every real Harborlight message includes a reference code. A message with no code is itself a warning sign — the app notes this.

Additional signals only (not the core verdict): URL check via Google Safe Browsing; phone number check via FTC reported-call data.

**The app never says a message is "safe."** It reports what it found.

## Deferred

- Spanish translation — cut for time; key screens first if time allows.
- Sign-in / authentication — not needed.
- Automatic hold expiry — not needed for the prototype.
- Check a message — built only if time allows after Safe send is complete.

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
| FTC Do Not Call | Phone checks (Check a message) | Complaint data, not a verified registry | "Could not check" — never fail the request |

Cache results in the database. Serve cached value when API is unavailable.

## Requirement ID prefixes

| Spec | Prefix |
|---|---|
| Safe send | `SS-` |
| Check a message | `CM-` |
