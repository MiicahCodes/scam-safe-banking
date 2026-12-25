# Decisions

**Date:** 2026-12-23
**Decision:** ~~Use a shell `command` action (no agent) for the prompt-logging hook.~~ *(Superseded — see prompt hook decision at end of file.)*
**Reason:** Runs without spending credits; exits 0 with no stdout so it never injects context or blocks a prompt.
**Alternatives:** Agent action — would work but costs credits and could add unwanted context.

---

**Date:** 2026-12-23
**Decision:** Use an `agent` action for the outcome-logging hook.
**Reason:** Structured log-writing requires reading the existing file and composing text across sections, which a shell one-liner can't do reliably.
**Alternatives:** Shell command — feasible for simple appends but not for finding the latest section and inserting structured content.

---

**Date:** 2026-12-23
**Decision:** Store the two hooks in separate files.
**Reason:** One concern per file makes each hook easier to read, edit, or disable independently.
**Alternatives:** Single combined hook file — slightly less ceremony but couples unrelated behaviours.

---

**Date:** 2026-12-23
**Decision:** Use Next.js (API routes) + Prisma + Postgres + Mantine + TypeScript, deployed on Vercel (web) and Neon (database).
**Reason:** Single repo and single deploy keeps local setup to one command (`docker compose up && npm run dev`) and eliminates cross-service auth and CORS. API routes keep secrets server-side. Neon gives consistent Postgres across local and production. Mantine minimises UI wiring within the build constraint.
**Alternatives:** Next.js + NestJS as a separate API — better structure at scale but adds setup time and a second hosting target, dropped for now. SQLite — simpler locally but needs swapping for serverless hosting. Tailwind/shadcn — more control but slower to assemble.

---

**Date:** 2026-12-23
**Decision:** Store all monetary values as integer cents.
**Reason:** Avoids floating-point rounding errors in financial calculations.
**Alternatives:** Decimal/float — simpler to read but risks rounding errors at the display and calculation layer.

---

**Date:** 2026-12-23
**Decision:** Business logic lives in `src/server/` only; route handlers and pages are thin.
**Reason:** Keeps logic testable in isolation and prevents it from leaking into HTTP or rendering concerns.
**Alternatives:** Logic inline in route handlers — common but harder to test and reuse.

---

**Date:** 2026-12-23
**Decision:** Cache external API results in the database; serve the cached value when the API is unavailable.
**Reason:** Prevents user-facing failures caused by upstream outages; reduces redundant API calls.
**Alternatives:** No cache, fail on outage — simpler but poor user experience and potentially costly in API calls.

---

**Date:** 2026-12-23
**Decision:** ~~Use Prisma 5 instead of Prisma 8.~~ *(Superseded by Prisma 6 decision below.)*
**Reason:** Node 26 breaks the Prisma 8 CLI; Prisma 5 is stable and fully compatible with the stack.
**Alternatives:** Prisma 8 — latest but non-functional on the current Node version.

---

**Date:** 2026-12-23
**Decision:** Use Prisma 6 (pinned to 6.19.3) instead of Prisma 7 or 8.
**Reason:** Prisma 7 and 8 moved datasource URL configuration from `schema.prisma` to a new `prisma.config.ts` file and replaced `@prisma/client` with new adapter packages. This is a large architectural shift that would require rewriting the client setup and migration workflow. Prisma 6 is the latest version that keeps the conventional `schema.prisma` + `DATABASE_URL` pattern and generates a standard `@prisma/client`.
**Alternatives:** Prisma 7/8 — cleaner long-term but too disruptive to adopt mid-build; worth revisiting when the migration guide is stable.

---

**Date:** 2026-12-23
**Decision:** Use Vitest as the test runner.
**Reason:** Integrates natively with the Vite/React ecosystem; no separate Jest config or Babel transform needed.
**Alternatives:** Jest — more widely used but requires additional transform setup for TypeScript and ESM.

---

**Date:** 2026-12-24
**Decision:** Safe send pause rule: new payee AND amount ≥ $500, OR memo contains a scam keyword (gift card, crypto, Bitcoin, urgent, emergency, iTunes).
**Reason:** New-payee-only would fire too often on small routine payments. Keywords alone are a weak signal (scammers tell victims what to write), so they are paired with an amount floor for the new-payee path and kept keyword-only for memo signals. "Wire" was excluded because it is a normal banking term that would cause too many false positives.
**Alternatives:** Amount-only threshold — misses scam payments to known payees. Keyword-only — too noisy and gameable. ML risk scoring — out of scope for this prototype.

---

**Date:** 2026-12-24
**Decision:** Scam questions are yes/no only — no free-text note field.
**Reason:** Keeps the interaction simple and focused. A note field adds complexity for the customer and is not needed to determine the outcome.
**Alternatives:** Optional note field — rejected; adds UI and DB complexity without changing the hold/proceed decision.

---

**Date:** 2026-12-24
**Decision:** Check a message is built around a sent-message log with reference codes, not sender ID or domain matching.
**Reason:** Sender IDs and email domains can be spoofed; checking them gives false confidence. The only reliable signal is whether Harborlight has a record of actually sending the message, which a reference-code log provides.
**Alternatives:** Sender ID / domain matching — rejected; spoofable and misleading. Full message authentication (DKIM etc.) — out of scope and not demoable in a prototype.

---

**Date:** 2026-12-24
**Decision:** Use Google Safe Browsing (free tier) for URL checks in the prototype; note that production would require Google Web Risk.
**Reason:** Safe Browsing's free tier is non-commercial use only, which is fine for a demo. Web Risk is the commercial API a real bank would use.
**Alternatives:** Web Risk now — costs money; unnecessary for a prototype.

---

**Date:** 2026-12-24
**Decision:** Use an `agent` action for the prompt-logging hook (supersedes the shell command decision above).
**Reason:** Command hooks do not receive the user's prompt text — `USER_PROMPT` is not passed to the hook environment. Debugged with Claude's help; confirmed stdin is empty and the env var is absent. An agent hook runs in a fresh context but can be given the prompt via `HOOK_INSTRUCTION` blocks included in each message, which is the current approach.
**Alternatives:** Shell command hook — tried first; cannot access the prompt text so cannot log it.

---

**Date:** 2026-12-24
**Decision:** When Margaret answers yes to "Did someone contact you first?", offer to check that message inline within the Safe send flow.
**Reason:** This is the most natural moment to use Check a message — the question surfaces the exact scenario the feature is designed for. Keeping her in the payment flow reduces friction and makes the connection between the two features obvious.
**Alternatives:** Separate entry point only — requires the customer to navigate away and remember to come back; likely too much friction.

---

**Date:** 2026-12-24
**Decision:** If a message check during Safe send finds the message looks like a scam (no reference code, unrecognised code, or flagged URL), keep the payment on hold regardless of the customer's other answers.
**Reason:** Scammers coach victims on what to say, so a clean set of yes/no answers is not enough to release a payment when the message itself is suspicious. A valid reference code cannot be faked; it is a stronger signal than self-reported answers.
**Alternatives:** Treat message check as advisory only and let other answers determine the outcome — weaker protection; undermines the purpose of the reference code log.

---

**Date:** 2026-12-24
**Decision:** If Check a message results look like a scam, show a call-the-bank option and a cancel-held-payment button on the results screen.
**Reason:** The customer may have arrived at Check a message from Safe send mid-flow, or independently after already being targeted. Either way, the moment she discovers a message is suspicious is exactly when she needs to act on a held payment — not navigate back through the app to find it.
**Alternatives:** Require navigation back to the payment flow — creates unnecessary steps at a high-stress moment.

---

**Date:** 2026-12-24
**Decision:** Defer "remember checked messages to auto-hold later payments" to "with more time".
**Reason:** Useful in production but adds significant complexity (persistent message store, matching logic against future payments). Not needed to demonstrate the core protection story.
**Alternatives:** Build now — out of scope for the prototype timeline.

---

**Date:** 2026-12-24
**Decision:** "Suspicious message" is defined as: no reference code present, a reference code not in Harborlight's sent-message log, or a URL flagged as dangerous by Safe Browsing. An unflagged URL or a phone number in the FTC database alone does not count as suspicious.
**Reason:** Unflagged URLs and FTC phone numbers are weak signals reported for context — treating them as holds would cause too many false positives. The reference-code log and Safe Browsing flags are stronger, more objective signals.
**Alternatives:** Treat any URL or phone number finding as suspicious — too noisy; would hold payments on common legitimate messages that happen to contain a link.

---

**Date:** 2026-12-24
**Decision:** If Margaret chooses "release anyway" after a suspicious message check, show one confirmation screen first stating that Harborlight has no record of sending that message, before the payment goes through.
**Reason:** The customer always has the final say, but this is the highest-risk moment in the flow — she is overriding a strong signal. One confirmation gives her a last chance to reconsider without blocking her. It also makes the override a deliberate act rather than an accidental tap.
**Alternatives:** No confirmation — simpler but loses the last-moment pause at the highest-risk point. Multiple confirmations — excessive friction; one is enough.

---

**Date:** 2026-12-24
**Decision:** Use `@tabler/icons-react` for UI icons.
**Reason:** Mantine's documentation recommends Tabler Icons as the companion icon set; they're the most commonly used icons with Mantine and cover all the icons needed (check, warning triangle, X). The alternative (Heroicons or custom SVGs) would require more setup with no benefit.
**Alternatives:** Heroicons, Lucide, inline SVGs.

---

**Date:** 2026-12-24
**Decision:** The prompt hook stopped running after the account switch, so no prompts were logged after the 11:53 entry. The gap was handled by hand. The exact messages still in the chat were copied into `docs/ai-log/2026-12-24.md` under the 12:15 and 15:55 entries and the two outcome blocks after them, each with the line "(Added by hand afterwards because the prompt hook didn't run.)". No prompt was reconstructed or guessed. Outcome entries kept being written, and the commit history covers the same stretch.
**Reason:** The log is the record of what was asked, so a missing prompt should show as a gap, not be filled in from memory. The cause of the hook stopping is not confirmed beyond the timing. The 12:15 and 15:55 headings were written by Kiro, not the hook, so their times are approximate; the commit times for that stretch are 15:49 to 16:56.
**Alternatives:** Leave the gap unmarked, which loses the prompts we still have. Rebuild prompts from the commit history, which would be guesses. Add a new time heading for every turn, which would invent times.
---

**Date:** 2026-12-24
**Decision:** A clean message check does not release a held payment (UP-14). The check is only offered when the first answer is Yes, and any Yes holds the payment. The customer can still release it herself.
**Reason:** The customer always has the final say, and a clean check proves one message is genuine, not that the payment is safe. UP-14 now says so.
**Alternatives:** Let a clean check clear the first Yes and release the payment automatically.
---
**Date:** 2026-12-24
**Decision:** A zero or negative amount shows "Please enter an amount greater than zero." This is built in the safe-send spec. The prototype keeps its `min={0.01}` clamp.
**Reason:** UP-08 requires the error. The prototype is a throwaway, and `validatePayment` already has the rule and its tests.
**Alternatives:** Fix the prototype's amount field now.
Built in the safe-send-backend spec.
---
**Date:** 2026-12-24
**Decision:** Changing the first answer back to No clears the stored message check result. This is built in the safe-send spec. The prototype keeps the result.
**Reason:** A result for a message the customer no longer says contacted her should not keep deciding whether the payment is held.
**Alternatives:** Keep the result until a new payment starts, which is what the prototype does.
Built in the safe-send-backend spec.
---
**Date:** 2026-12-24
**Decision:** The balance and recent payments stay fixed in the prototype. In the safe-send spec they come from the database.
**Reason:** UP-23 and UP-24 say the prototype data is fixed, and real balances belong with the database.
**Alternatives:** Update the fixed balance and payments in the prototype after a send.
Built in the safe-send-backend spec.
---
**Date:** 2026-12-24
**Decision:** The bank number in the held and confirm-release cards is a `tel:` link. This is built in the safe-send spec. The prototype keeps plain text there.
**Reason:** A customer on a phone can tap to call. The "Call us" button in the check result is already a `tel:` link.
**Alternatives:** Leave the number as plain text.
Built in the safe-send-backend spec.
---
**Date:** 2026-12-24  
**Decision:** In the safe-send backend, the form sends a payee id for a saved payee or a name for "Someone new". The server sets the new-payee flag, and "Someone new" always counts as new even when the name matches a saved payee.  
**Reason:** A scammer can use a name Margaret knows, and the client should not be able to claim a payee is known.  
**Alternatives:** Match by name, ignoring letter case, which the matching-name trick defeats. Trust a client flag.  
---
**Date:** 2026-12-24  
**Decision:** Until the Check a message spec is built, the browser sends its fake message check result with the answers. This is temporary. Reset demo has no protection, which is demo-only.  
**Reason:** The server cannot look up checks yet. A browser could claim a message was clean, so this is not safe for production.  
**Alternatives:** Store checks on the server now, which belongs to the Check a message spec.  
---
---
**Date:** 2026-12-24
**Decision:** Add `zod` (dependency) and `fast-check` (dev dependency) for the safe-send backend.
**Reason:** `zod` validates request bodies at the API edge and gives typed results, so nothing in `src/server/` trusts raw input. `fast-check` runs property tests on the pause rule and hold decision across many inputs, which examples alone miss.
**Alternatives:** Valibot, which is smaller but less familiar, and the size saving does not matter on the server. Hand-written checks, which repeat code and lose the inferred types. Example-only tests, which cover chosen cases but not the whole input space.
---

**Date:** 2026-12-24
**Decision:** A held payment on the Dashboard links back to the held screen (a "Review payment" button), through a new route that fetches one payment. The message check result sent with the answers is stored with the payment.
**Reason:** After a reload or after leaving the held screen, a held payment had no way to be released or cancelled. The held wording depends on the check result, so it has to be stored too, or a restored payment could say "we have no record" when the finding was a flagged link.
**Alternatives:** Leave held payments stuck until a reset. Restore the payment without the result and use neutral wording, which loses what the check found.
---
**Date:** 2026-12-24
**Decision:** Reset demo stays on for the deployed demo, behind a `DEMO_MODE` environment flag that is on in Vercel and off by default.
**Reason:** The route deletes all data and has no sign-in, so a copy of the app should not expose it by accident. The deployed demo still needs it to be repeatable.
**Alternatives:** Always on, which exposes it everywhere. Remove it from the deployed app, which makes the demo harder to rerun.
---
**Date:** 2026-12-24
**Decision:** Held payments do not reserve money in the demo. This is listed under "with more time" in the README.
**Reason:** Two held payments can add up to more than the balance, and the second release then fails with a clear message. Reserving funds adds a second balance and release logic that the demo does not need.
**Alternatives:** Reserve the amount when a payment is held and give it back on cancel, which is closer to a real bank.
---

**Date:** 2026-12-25
**Decision:** The phone check in Check a message uses the FCC consumer complaints open data (`opendata.fcc.gov`, dataset `3xyp-aqkj`), not the FTC Do Not Call reported calls API. The server sends only the phone number, looked up as an exact match on `caller_id_number` or `advertiser_business_phone_number`.
**Reason:** The FTC API has no phone number filter. Its filters are the created and violation dates, state, city, area code, and the robocall flag, and the area code is most likely the filer's, not the caller's, so a number could only be found by scanning reports and most would be missed. We could not open the FTC's own documentation page. The Microsoft connector page that mirrors the endpoint and the search result for the FTC page list the same filters. The FCC data was tested with curl: both number fields exist and are stored as `NNN-NNN-NNNN`, an exact-match filter returned a known number's record and a count of 0 for a 555 number, lookups took 0.27 to 0.44 seconds, no key was needed, and the newest complaint was about a day old. It is unverified consumer complaints, so the wording says "reported by other people, not verified", and a miss "does not mean it is safe". Sample numbers use the fictional 555-01xx range, so the live demo can never show "reported".
**Alternatives:** Keep the FTC API with an area-code search, which only sees numbers reported from the same area code. Load the FTC or FCC daily files into the database, which is more work than this spec allows. Drop the phone check.
---
**Date:** 2026-12-25
**Decision:** The dangerous-link sample uses Google's Safe Browsing malware test page, `http://testsafebrowsing.appspot.com/s/malware.html`.
**Reason:** It is the address Google's own API documentation shows as a matching example. The phishing test page is on Google's test site, but its API result is not documented, and we could not confirm it without a key. The last task of the check-message spec checks the sample with a real key.
**Alternatives:** The phishing test page, which fits a fake bank message better but is unconfirmed.
---

