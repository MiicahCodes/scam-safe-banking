# Implementation Plan

## Overview

This plan builds the server-side Check a message test-first. Each piece has a test step followed by a code step. The test step writes tests, runs them, confirms they fail for the right reason, and is committed on its own. It may add a minimal stub so `npm run build` and `npm run lint` still pass. The code step makes the tests pass and is committed separately. Work happens on the branch `feat/check-message`.

Test names start with the criterion ID, for example `CM-4.2:`. Commit messages use the task number as the ID, for example `test(check-message): CM-T3.1 finder examples` and `feat(check-message): CM-T3.2 add finders and verdicts`. Do not use `sed -i`; edit files with normal file edits.

## Tasks

- [x] 1. Add the models and the key setting
  - [x] 1.1 Add the Prisma models and the environment variable
    - Add `SentMessage`, `MessageCheck`, and `ApiCache` as in the design. Add `messageCheckId` and the `check` relation to `Payment`, and keep the old `messageCheck` Json column until task 9.
    - Run `npm run db:push` for the demo database and make the test database setup pass `--accept-data-loss` when it pushes.
    - Add `GOOGLE_SAFE_BROWSING_API_KEY` (optional, `undefined` when empty) to `src/server/env.ts`, and an empty placeholder with a comment to `.env.example`.
    - _Requirements: 1.1, 7.1, 13.1, 13.2_
  - [x] 1.2 Write the model and environment tests
    - `src/test/message-models.test.ts` against the test database: `CM-1.1` a sent message saves, and a duplicate code is rejected. `CM-7.1` a check saves with its three verdicts and the matched sent message. `CM-6.1` an API cache row saves and a key is unique. `CM-9.3` the `MessageCheck` table has no column that could hold text, links, or numbers (read the column names). `CM-13.1` the key is `undefined` when empty or unset and its name does not start with `NEXT_PUBLIC_`, and `CM-13.2` `.env.example` lists the variable with an empty value.
    - These describe behavior the schema and env file already give, so they cannot fail first. Show they can fail by temporarily removing the unique index and the placeholder line, then restore both.
    - _Requirements: 1.1, 6.1, 7.1, 9.3, 13.1, 13.2_

- [x] 2. Sent-message log in the seed
  - [x] 2.1 Write the seed tests
    - Extend `src/test/seed.test.ts`: `CM-1.2` the seed creates HBL-2026-0892 "Your statement is ready" on November 1, 2026 and HBL-2026-0901 "Your automatic payment was processed" on November 15, 2026. `CM-1.4` loading twice gives the same state. `CM-1.3` and `CM-10.6` after adding a saved check, a cache row, and a payment linked to the check, a reset removes all three and restores the log. Confirm they fail.
    - _Requirements: 1.2, 1.3, 1.4, 10.6_
  - [x] 2.2 Implement the seed changes
    - `resetDemoData` deletes payments first, then checks and cache rows, then restores `SentMessage` with noon UTC timestamps. Make task 2.1 pass.
    - _Requirements: 1.2, 1.3, 1.4, 10.6_

- [x] 3. Link finder, number finder, and verdicts
  - [x] 3.1 Write the example tests and stubs
    - Add `src/server/messageText.ts` (`findLinks`, `findPhoneNumbers`, `MAX_LINKS`, `MAX_PHONE_NUMBERS`) and `src/server/verdicts.ts` (`combineLinkVerdicts`, `combinePhoneVerdicts`, `normalizeCode`) as stubs that return empty values.
    - `src/test/messageText.test.ts`: `CM-3.1` links with trailing punctuation, duplicates, `http` and `https`, and an 11th link dropped. `CM-3.2` each of the five number formats, an 11-digit number with a leading 1, duplicates, and a 4th number dropped. `CM-3.3` text with neither.
    - `src/test/verdicts.test.ts`: `CM-4.7` and `CM-5.6` the combined verdicts, `no-links` and `no-numbers` for empty lists. `CM-7.2` and `CM-7.3` one exhaustive table over every code, link, and phone verdict (3 x 4 x 4) against `isSuspiciousResult`.
    - Confirm they fail for the right reason.
    - _Requirements: 3.1, 3.2, 3.3, 4.7, 5.6, 7.2, 7.3_
  - [x] 3.2 Implement the finders and verdicts
    - Make task 3.1 pass.
    - _Requirements: 3.1, 3.2, 3.3, 4.7, 5.6, 7.2, 7.3_

- [x] 4. Reference code lookup
  - [x] 4.1 Write the lookup tests and a stub
    - Add `src/server/codeLookup.ts` with a `lookupCode(code)` stub returning `no-code`. `src/test/codeLookup.test.ts` against the seeded test database: `CM-2.1` a logged code in several letter cases and with leading, trailing, and inner-edge spaces returns `sent` with the subject and sent time. `CM-2.2` an unknown code returns `no-record`. `CM-2.3` missing, empty, and spaces-only codes return `no-code`. Confirm they fail.
    - _Requirements: 2.1, 2.2, 2.3_
  - [x] 4.2 Implement `lookupCode`
    - Use `normalizeCode` and one database query. Make task 4.1 pass.
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 5. Hash-keyed cache
  - [x] 5.1 Write the cache tests and stubs
    - Add `src/server/apiCache.ts` with stubs for `cacheKey`, `getFresh`, `getAny`, and `put`. `src/test/apiCache.test.ts` against the test database: `CM-6.1` `put` stores a verdict under a 64-character hex key and the row has no link or number in any column. `CM-6.3` `getFresh` returns a verdict under 1 hour old and nothing for an older one (fake clock). `CM-6.4` `getAny` returns an older verdict. `CM-6.2` the same value under the kinds `link` and `phone` gets different keys. Confirm they fail.
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 5.2 Implement the cache
    - SHA-256 with `node:crypto`, and an upsert. Make task 5.1 pass.
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 6. Safe Browsing client
  - [x] 6.1 Write the Safe Browsing tests and stubs
    - Add `src/server/safeBrowsing.ts` with a `checkLinks` stub that returns `could-not-check` for every link, and a `fetchWithTimeout` stub in `src/server/http.ts` that calls `fetch`. `src/test/safeBrowsing.test.ts` with `fetch` stubbed (`vi.stubGlobal`) and the real test database for the cache: `CM-4.1` one request for all links with the four threat types, the platform, and the entry type. `CM-4.8` the key is in the `x-goog-api-key` header and not in the URL. `CM-4.2` a match gives `flagged` for that link only. `CM-4.3` an empty `{}` gives `not-flagged`. `CM-4.4` no links, no request. `CM-4.5` no key, no request, `could-not-check`. `CM-4.6` network error, HTTP 500, unreadable body, and a request that never finishes (fake timers past 3 seconds) each give a cached verdict when one exists and `could-not-check` otherwise. `CM-6.3` a fresh cached link is not sent. `CM-6.5` a failed request stores nothing. `CM-6.1` a successful request stores one verdict per link. Confirm they fail.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8, 6.1, 6.3, 6.5_
  - [x] 6.2 Implement `checkLinks` and `fetchWithTimeout`
    - As in the design. Log only a fixed label and the error name on failure. Make task 6.1 pass.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8, 6.1, 6.3, 6.5_

- [x] 7. FCC client
  - [x] 7.1 Write the FCC tests and stubs
    - Add `src/server/fccCalls.ts` with `formatForFcc` and a `checkNumbers` stub that returns `could-not-check`. `src/test/fccCalls.test.ts` with `fetch` stubbed and the real test database for the cache: `CM-5.1` one request per number with `$select=count(*)` and a `$where` on both number fields in `NNN-NNN-NNNN` form, and a count above 0 gives `reported`. `CM-5.2` a count of 0 gives `not-found`. `CM-5.3` no numbers, no request. `CM-5.4` `formatForFcc` accepts only 10 digits, and a digit string cannot add quotes or SoQL text to the query. `CM-5.5` network error, HTTP 500, unreadable body, and a request that never finishes each give a cached verdict when one exists and `could-not-check` otherwise. `CM-6.3` a fresh cached number is not sent. `CM-6.5` a failed lookup stores nothing. `CM-6.1` a successful lookup stores one verdict per number. Confirm they fail.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.3, 6.5_
  - [x] 7.2 Implement `checkNumbers`
    - One `GET` per uncached number in parallel, with `URLSearchParams` and the 3 second limit. Make task 7.1 pass.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.3, 6.5_

- [x] 8. Check service and route
  - [x] 8.1 Write the service and route tests and stubs
    - Add `src/server/messageCheck.ts` (`checkMessage`, `getMessageCheck`) as stubs, the `checkMessageSchema` stub in `schemas.ts`, a `POST /api/message-checks` route returning 501, and the new `MessageCheckResult` shape in `src/types/messageCheck.ts` (`id`, `phoneVerdict`, `sentAt`; update fixtures so existing tests compile).
    - `src/test/message-check-service.test.ts` (test database, `fetch` stubbed): `CM-7.1` a check is saved and its id returned. `CM-9.1` and `CM-9.3` after a check, no row in any table contains the message text, a link, a number, or the code. `CM-9.2` a console spy sees none of them, including when both services fail.
    - `src/test/message-check-route.test.ts`: `CM-8.1` the 200 body has exactly the documented keys, with `sentAt` and `subject` only for `sent`. `CM-8.2` message of 5,000 and 5,001 characters, code of 40 and 41. `CM-8.3` the empty-message text. `CM-8.4` invalid JSON and wrong types. `CM-8.5` the response never contains the text, a link, a number, or the code. `CM-8.6` with no key and both services down, the answer is 200 with `could-not-check`. `CM-8.7` a thrown error gives the generic 500. Confirm they fail.
    - _Requirements: 7.1, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3_
  - [x] 8.2 Write the property test for privacy
    - **Property 1: Nothing from the message leaves the server except the links and the phone numbers**
    - **Validates: Requirements 3.4, 5.4, 8.5, 9.1, 9.2, 9.3**
  - [x] 8.3 Implement the service, schema, and route
    - `checkMessage` runs the code lookup, the finders, and both clients in parallel, combines the outcomes, and saves the check. Add `checkMessageSchema` and `emptyMessage` to `MESSAGES`, and the route. Make tasks 8.1 and 8.2 pass.
    - _Requirements: 3.4, 5.4, 7.1, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3_

- [x] 9. Use the saved check in a payment
  - [x] 9.1 Write the payment tests
    - Update the existing tests that pass a `messageCheck` object (`payments-lifecycle`, `payments-get`, `api-routes`, `api-client`, `questions-api`, `holdDecision` fixtures) to the id-based request. New tests: `CM-10.1` the answers route accepts `messageCheckId` and rejects a `messageCheck` object. `CM-10.2` an unknown id gives 400 and the message from the design. `CM-10.3` a saved suspicious check holds the payment with `suspicious-message` when every answer is no. `CM-10.4` a saved suspicious check is ignored when "contacted first" is No. `CM-10.5` a held payment links the check and the payment request returns it. `CM-11.8` the questions screen sends the stored check's id. Add stubs so the build passes. Confirm the new tests fail.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 11.8_
  - [x] 9.2 Implement the id-based flow
    - `submitAnswers(id, answers, messageCheckId)` with `unknown-check`, the strict `answersSchema` with `messageCheckId`, `toView` through the `check` relation, `api.submitAnswers`, and `useScamQuestions`. Drop the old `messageCheck` Json column from the schema. Make task 9.1 pass.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 11.8_

- [x] 10. Check screen
  - [x] 10.1 Write the screen tests and stubs
    - Add `checkMessage` to `src/lib/api.ts` (stub), `describeLinkVerdict` and `describePhoneVerdict` to `messageFindingText.ts` (stubs returning `null`), and `formatLongDate` to `format.ts` (stub).
    - Tests: `CM-11.1` choosing "Check this message" sends the code and text, shows a loading state, and shows the result. `CM-11.2` a failed request shows the error, keeps both fields, and shows no result. `CM-11.3` to `CM-11.5` wording for every code, link, and phone verdict (table-driven). `CM-11.6` no combination of verdicts says a message, link, or number is "safe", except the phrase "does not mean ... is safe". `CM-11.7` a suspicious result shows the warning, Call us, and Cancel my held payment when a payment is held. `CM-11.9` text size, icons, and 44px targets, extending the existing tests. Confirm they fail.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.9_
  - [x] 10.2 Implement the screen changes
    - `checkMessage` in the API client, async `useMessageChecker` with `checking` and `checkError`, the wording functions, `formatLongDate`, and the link and phone sections in `MessageChecker.tsx` with `ApiErrorNote`. Make task 10.1 pass.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.9_

- [x] 11. Sample messages
  - [x] 11.1 Write the sample tests and a stub
    - Add `src/lib/sampleMessages.ts` exporting an empty list. Tests: `CM-12.1` three samples with the codes and content described in the design. `CM-12.3` every link in every sample ends in `.example` except the Google malware test page, and every phone number is in the 555-01xx range. `CM-12.2` choosing a sample fills the code and text and runs the check once (API mocked). `CM-12.4` each sample is a labeled button at least 44px tall. Confirm they fail.
    - _Requirements: 12.1, 12.2, 12.3, 12.4_
  - [x] 11.2 Implement the samples
    - The three samples, `runSample` in `useMessageChecker`, and the "Try a sample message" buttons. Make task 11.1 pass.
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [x] 12. Remove the fakes
  - [x] 12.1 Write the removal test
    - `CM-14.1` and `CM-14.2` a source scan test: `src/lib/fakeDecisions.ts` does not exist, nothing under `src` mentions `fakeMessageCheck`, `SENT_MESSAGES`, or `SEEDED_BAD_URL`, and `isSuspiciousResult` has exactly one definition (`CM-14.3`). Confirm it fails.
    - _Requirements: 14.1, 14.2, 14.3_
  - [x] 12.2 Delete the fakes
    - Delete `fakeDecisions.ts` and its tests, remove the fake data from `prototypeData.ts` along with anything in that file nothing imports, and update `structure.md` where it names the fakes. Make task 12.1 pass.
    - _Requirements: 14.1, 14.2, 14.3_

- [x] 13. Documentation
  - [x] 13.1 Write the documentation
    - No tests: this is a docs task. Update the README with: the key is optional, Safe Browsing's free tier is non-commercial and a real bank would use Web Risk, the FCC data is unverified, updated daily, needs no key, and is looked up by number, and what the Check screen shows without a key. Say the live demo cannot show "reported" because the sample numbers use 555-01xx, and that "flagged" needs a Safe Browsing key.
    - Add a "Deploy" section to the README with the steps in task 14: after merging, run `prisma db push` and the seed against the Neon database, and add the Google key in Vercel's environment variables.
    - Update `product.md`, `architecture.md`, and `docs/plan.md` to name the FCC complaints data, not the FTC data, as the phone check source. Keep the "Demo mode" and "With more time" README sections.
    - _Requirements: 13.3, 13.4, 13.5, 13.6_

- [x] 14. Final checkpoint
  - Run `npm run build`, `npm run lint`, and `npm test`; all must pass.
  - Check the FCC lookup with curl: read one number from the newest records of dataset `3xyp-aqkj` and confirm that looking it up as an exact match returns a count above 0. Do not store the number.
  - Check Safe Browsing with a real key in `.env` (never committed): start the app, choose the dangerous-link sample, and confirm "flagged" shows. Then remove the key and confirm "could not check" shows and the result is still suspicious from the unknown code. If there is no key, record that this step was not done.
  - Walk the demo: the three samples, then a payment with a "Yes" to the first question and a suspicious sample, which must hold even with every other answer No.
  - Open the pull request for `feat/check-message`.
  - After merging, deploy by hand: the Neon database needs `prisma db push` and the seed run again, because of the new tables and the dropped `messageCheck` column. The Google Safe Browsing key must be added in Vercel's environment variables (`GOOGLE_SAFE_BROWSING_API_KEY`), and the app redeployed. Neither can be done from the repo. The same steps are in the README's Deploy section.

## Review fixes

Findings from the code review of this branch, plus changes you asked for after it. Tests come first in each pair.

- [x] 15. Keep a cache write failure from changing a verdict
  - [x] 15.1 Write the tests
    - `CM-6.6` with `put` throwing after Safe Browsing flags a link, `checkLinks` still returns `flagged` and nothing is logged beyond a fixed label and the error name. With `put` throwing after a count above 0, `checkNumbers` still returns `reported` and the check does not fail. Confirm they fail.
    - _Requirements: 6.6_
  - [x] 15.2 Fix it
    - Move the cache write out of the request `try` in both clients and make it best effort.
    - _Requirements: 6.6_

- [x] 16. Log only the error name and code
  - [x] 16.1 Write the tests
    - `CM-9.4` with the database throwing an error whose message and arguments contain the entered code, the check route and the payment routes answer the generic 500 and no console call contains the code, the message, or the stack. Confirm they fail.
    - _Requirements: 9.4_
  - [x] 16.2 Fix it
    - Make `withErrorHandling` log only `name` and `code`. This also closes the Security review item for the safe-send routes.
    - _Requirements: 9.4_

- [x] 17. Give two criteria a test with their ID
  - [x] 17.1 Write the tests
    - `CM-3.4` a Safe Browsing request holds only links and fixed parameters and an FCC request only a formatted number. `CM-5.7` a `reported` phone verdict with a sent code is not suspicious and does not change the Hold_Decision. If both pass already they cannot fail first; show they can fail by temporarily breaking the code, then restore it.
    - _Requirements: 3.4, 5.7_
  - [x] 17.2 Fix it
    - Only if a test fails. Otherwise record that no code change was needed.
    - _Requirements: 3.4, 5.7_

- [x] 18. Run the privacy property 100 times
  - [x] 18.1 Write the test
    - Set `numRuns` to 100 and add a check that the file reads it. Confirm the file stays under about 5 seconds.
    - _Requirements: 3.4, 9.1, 9.2_
  - [x] 18.2 Fix it
    - Only if it is too slow, reduce the per-run reset work.
    - _Requirements: 3.4, 9.1, 9.2_

- [x] 19. One table for each verdict's badge, icon, and sentence, and no check marks
  - [x] 19.1 Write the tests
    - Add `LINK_FINDINGS` and `PHONE_FINDINGS` stubs to `messageFindingText.ts`. `CM-11.12` unit tests: every verdict has a label, an icon key (`alert` or `info`), and a sentence, or `null` for `no-links` and `no-numbers`. `CM-11.11` for every verdict combination, the rendered result has no check-mark icon, and `not-flagged` and `not-found` use the info icon. `CM-11.9` every status still has an icon and text. Confirm they fail.
    - _Requirements: 11.9, 11.11, 11.12_
  - [x] 19.2 Fix it
    - Build the tables, make the describe functions and `MessageChecker.tsx` read from them, and remove `IconCircleCheck` from the component.
    - _Requirements: 11.9, 11.11, 11.12_

- [x] 20. Leave Harborlight's own number out of the phone check
  - [x] 20.1 Write the tests
    - `CM-3.5` a message whose only number is the bank number gives `no-numbers` and makes no FCC request. A message with the bank number and another number looks up only the other number. Confirm they fail.
    - _Requirements: 3.5_
  - [x] 20.2 Fix it
    - Filter the bank number's digits out in `checkMessage`, reading `BANK_PHONE_NUMBER`.
    - _Requirements: 3.5_

- [x] 21. Scam words as an extra signal
  - [x] 21.1 Write the tests
    - Add stubs: `src/server/scamKeywords.ts` (`SCAM_KEYWORDS`, `findScamKeywords`) and `describeScamKeywords` in `messageFindingText.ts`. `CM-15.1` words found in any letter case. `CM-15.2` `pauseRule.ts` and the message check read the same list (one definition under `src`). `CM-15.3` the route returns `scamKeywords` with words from the list only, and nothing is saved or returned by `getMessageCheck`. `CM-15.4` and `CM-15.5` the two calm notes with an icon. `CM-15.6` no note when none are found. `CM-15.7` a message with scam words and a sent code is still not suspicious, and the Hold_Decision is unchanged. `CM-15.8` no note contains "scam" or says she is being scammed. Confirm they fail.
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8_
  - [x] 21.2 Fix it
    - Implement the shared list and finder, use it in `pauseRule.ts` and `checkMessage`, return `scamKeywords` from the route, and show the notes on the Check screen.
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8_

- [x] 22. Ask whether the message matches the one we sent
  - [x] 22.1 Write the tests
    - `CM-11.10` for a `sent` code the result shows "Does your message match this one?" and the line that a real code can be copied, and no other verdict shows it. Confirm they fail.
    - _Requirements: 11.10_
  - [x] 22.2 Fix it
    - Add the text to `messageFindingText.ts` and render it under "We sent this".
    - _Requirements: 11.10_

- [x] 23. Demo number helper and script
  - [x] 23.1 Write the tests
    - Add `src/server/reportedNumber.ts` with a stub that returns `null`. `CM-16.1` with `fetch` stubbed: the request asks for caller ID counts in the last 30 days, only toll-free area codes, grouped, ordered by count descending, limit 1; a response with a number returns it formatted. `CM-16.2` the helper and the script write no file and no database row (spy on `fs` writes and check the tables). `CM-16.3` an error, an unreadable body, and an empty answer return `null`, and the script prints a plain message and exits non-zero. A script test runs it with a stubbed fetch. Add the `demo:reported-number` script entry and `scripts/demoReportedNumber.ts` as stubs. Confirm they fail.
    - _Requirements: 16.1, 16.2, 16.3_
  - [x] 23.2 Fix it
    - Implement the helper and the script, printing the number and one example message such as "Final notice from your bank: call <number> today to avoid fees." to the terminal only.
    - _Requirements: 16.1, 16.2, 16.3_

- [x] 24. Optional live check
  - [x] 24.1 Write the tests
    - `CM-16.5` an always-on test reads `src/test/live-checks.test.ts` and confirms it uses `skipIf(process.env.RUN_LIVE_CHECKS !== "true")` and that the default `npm test` skips it. `CM-16.4` the live test itself: with `RUN_LIVE_CHECKS=true`, get a number from the helper, post a message containing it to the check route against the test database with the real network, expect `phoneVerdict` `reported`, and expect no table to hold the number. Confirm that without the variable it is skipped.
    - _Requirements: 16.4, 16.5_
  - [x] 24.2 Run it once for real
    - Run `RUN_LIVE_CHECKS=true npx vitest run src/test/live-checks.test.ts` and fix anything that fails. Never print or commit the number.
    - _Requirements: 16.4_

- [x] 25. Documentation for the review fixes
  - [x] 25.1 Write the documentation
    - No tests: this is a docs task. In the README, explain `npm run demo:reported-number` (what it queries, that it prints to the terminal only, how to use the number in Check a message) and the optional live test (`RUN_LIVE_CHECKS=true`, never in the normal suite), and why the samples use fictional numbers (real numbers belong to real lines and would change; 555-01xx is reserved for fiction). Add "saved checks expire" under "With more time". Leave rate limiting to the Security review.
    - _Requirements: 16.6, 16.7_

- [ ] 26. Final checkpoint for the review fixes
  - Run `npm run build`, `npm run lint`, and `npm test`; all must pass. Run `npm run demo:reported-number` once and confirm it prints a number and an example. Push the branch.

## Notes

- Estimated time is about two hours if the tests stay small. If time runs short, cut in this order: the property test (8.2), then the sample buttons (task 11), then the phone check (task 7, leaving `could-not-check` for numbers). Do not cut the saved check in the payment, the privacy tests, or the fallbacks.
- The failing-test commit for each pair must still pass `npm run lint` and `npm run build`. Add a stub in the same commit when a test needs a function that does not exist yet.
- Tests never call the real Google or FCC service. They stub `fetch`.
- The pending Security review item that makes `withErrorHandling` log only the error name and code is separate from this spec.
- Review findings become tasks under a "Review fixes" heading in this file before they are fixed.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "3.1"] },
    { "id": 2, "tasks": ["2.1", "5.1"] },
    { "id": 3, "tasks": ["2.2", "3.2", "5.2"] },
    { "id": 4, "tasks": ["4.1", "6.1", "7.1"] },
    { "id": 5, "tasks": ["4.2", "6.2", "7.2"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2"] },
    { "id": 8, "tasks": ["8.3"] },
    { "id": 9, "tasks": ["9.1"] },
    { "id": 10, "tasks": ["9.2"] },
    { "id": 11, "tasks": ["10.1"] },
    { "id": 12, "tasks": ["10.2"] },
    { "id": 13, "tasks": ["11.1"] },
    { "id": 14, "tasks": ["11.2"] },
    { "id": 15, "tasks": ["12.1"] },
    { "id": 16, "tasks": ["12.2"] },
    { "id": 17, "tasks": ["13.1"] },
    { "id": 18, "tasks": ["14"] },
    { "id": 19, "tasks": ["15.1", "16.1", "17.1", "18.1", "19.1", "20.1"] },
    { "id": 20, "tasks": ["15.2", "16.2", "17.2", "18.2", "19.2", "20.2"] },
    { "id": 21, "tasks": ["21.1", "22.1", "23.1"] },
    { "id": 22, "tasks": ["21.2", "22.2", "23.2"] },
    { "id": 23, "tasks": ["24.1"] },
    { "id": 24, "tasks": ["24.2"] },
    { "id": 25, "tasks": ["25.1"] },
    { "id": 26, "tasks": ["26"] }
  ]
}
```
