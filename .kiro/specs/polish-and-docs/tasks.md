# Implementation Plan

## Overview

This plan builds the polish pass test-first. The theme and the shared components come first, then the pure helpers, then the screens in the order a customer meets them, then the README and the AI log index. Each piece has a test step followed by a code step. The test step writes tests, runs them, confirms they fail for the right reason, and is committed on its own. It may add a minimal stub so `npm run build` and `npm run lint` still pass. The code step makes the tests pass and is committed separately. Work happens on the branch `feat/polish-and-docs`.

Test names start with the criterion ID, for example `PD-14.4:`. Commit messages use the scope `polish` and the task number, for example `test(polish): PD-T2.1 shared component tests` and `feat(polish): PD-T2.2 add shared components`. Do not use `sed -i`; edit files with normal file edits.

Existing tests that change on purpose are updated in the test step of the task that changes them: the sample button labels, "No recent payments yet.", the confirm-release page, the verdict table `icon` key and the info-icon clause in CM-11.11, the Cancelled text, and the exact-key test for the account summary.

## Tasks

- [x] 1. Theme, colors, and steering
  - [x] 1.1 Write the theme tests
    - `PD-1.1` the theme's primary color is `#042C53`, the accent is `#1D9E75`, the page background is `#F4F6F9`, and the card radius is 12 to 16 px. `PD-1.2` every Tone pair in `colors.ts` and every text color on its background is at least 4.5 to 1 (extend the contrast test). `PD-1.4` the "Review payment" color passes on white and no amber text is used on white. `PD-14.1` and `PD-14.3` the Badge styles set `height: auto`, `whiteSpace: normal`, `textOverflow: clip`, `overflow: visible`, and `textTransform: none`, and fail if any is nowrap, ellipsis, a fixed height, or uppercase. `PD-1.8`, `PD-1.9` `ui.md` lists the new colors and no longer lists `#1B3A5C` or `#E8A838`, `product.md` lists `PD-`, and `conventions.md` lists `polish`. Add the new values as stubs so the build passes. Confirm the tests fail.
    - _Requirements: 1.1, 1.2, 1.4, 1.8, 1.9, 14.1, 14.3_
  - [x] 1.2 Implement the theme
    - Rewrite `src/lib/colors.ts` and `src/app/theme.ts` as in the design: the navy and teal ramps, the Tones as Badge variants, the Badge styles, `NumberInput` with `hideControls`, the `SegmentedControl` look with `src/app/harbor.module.css`, the radius, and the page background. Move every existing Badge use to a Tone name. Update `ui.md`, `product.md`, and `conventions.md`. Make task 1.1 pass and keep the whole suite green.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 14.1_

- [x] 2. Shared components
  - [x] 2.1 Write the component tests and stubs
    - Add stubs for `StatusChip`, `Banner`, `ScreenHero`, `DetailRows`, `FindingRow`, and `PhoneButton` in `src/components/`. Render tests: each takes its props and shows its text, icon, and Tone; `PhoneButton` is a link with the `tel:` address from `bank.ts` at least 44 px tall; `Banner` and `ScreenHero` have their icon marked `aria-hidden` and the title as a heading or alert text. `PD-14.4` every Chip label in the app (verdict tables, status labels, sample labels) renders with its full text. `PD-14.2` every Chip label is in sentence case (a helper in `src/test/` with the allowed names Harborlight, FCC, Google). `PD-1.6`, `PD-1.7` a source scan finds no Chip color or `color=` prop set outside the theme and only Tabler outline icons. Confirm the new tests fail.
    - _Requirements: 1.6, 1.7, 14.2, 14.4, 14.5_
  - [x] 2.2 Implement the shared components
    - As in the design. Make task 2.1 pass.
    - _Requirements: 1.6, 1.7, 14.2, 14.4, 14.5_

- [x] 3. Pure helpers
  - [x] 3.1 Write the example tests and stubs
    - Add `src/lib/initials.ts` (`ownerInitials`, `payeeTileInitials`), `src/lib/answeredProgress.ts`, and `checkBanner` in `messageFindingText.ts` as stubs. `PD-2.2` Margaret Chen gives MC, a one-word name gives one letter. `PD-3.4` Water Board gives WB, Dr. Patel gives DP, Corner Deli gives CD, a one-word name gives two letters. `PD-6.2` zero, some, and all answered. `PD-11.1` the banner order over the verdict combinations: suspicious first, then could-not-check, then sent, then none. `PD-11.3` the tone of each verdict table entry. Confirm they fail.
    - _Requirements: 2.2, 3.4, 6.2, 11.1, 11.3_
  - [x] 3.2 Write the property test for owner initials
    - **Property 1: Owner initials come from the first and last word**
    - **Validates: Requirements 2.2**
  - [x] 3.3 Write the property test for payee tiles
    - **Property 2: Payee tiles use at most two uppercase letters from the name**
    - **Validates: Requirements 3.4**
  - [x] 3.4 Write the property test for progress
    - **Property 3: Progress counts the answered questions**
    - **Validates: Requirements 6.2**
  - [x] 3.5 Implement the helpers
    - Implement the three helpers and `checkBanner`, and change the verdict tables to `{ label, tone, sentence }`. Update the tests that used the old `icon` key. Make tasks 3.1 to 3.4 pass.
    - _Requirements: 2.2, 3.4, 6.2, 11.1, 11.3_

- [x] 4. App shell, favicon, and page titles
  - [x] 4.1 Write the shell tests and stubs
    - Add an `ownerName: ""` stub to `AccountSummary` and `getAccountSummary`, an `AppHeader` stub, and no other files. `PD-2.3` the account route returns `ownerName` and no other new key (update the exact-key test). `PD-2.1` the header shows the logo mark, the text "Harborlight Bank" as a link to `/`, and a circle with the initials. `PD-2.4` no initials while the summary is loading and when it fails. `PD-2.5` the circle's accessible name is the full owner name. `PD-2.6` `src/app/icon.svg` exists, holds the navy square and teal mark, and `favicon.ico` is gone. `PD-2.7` the root layout has the default title and the `%s · Harborlight Bank` template, each screen folder's layout exports the right title, and `not-found.tsx` exports "Page not found · Harborlight Bank". Confirm they fail.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_
  - [x] 4.2 Implement the shell
    - `ownerName` from the database, `AppHeader`, the layout, the per-folder `layout.tsx` files, `icon.svg`, and the deleted `favicon.ico`. Make task 4.1 pass.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

- [x] 5. Dashboard and empty state
  - [x] 5.1 Write the Dashboard tests
    - With seed data: `PD-3.1` "Welcome back, Margaret", the Demo chip, the large balance, "Available balance". `PD-3.2` two action cards that are links at least 44 px tall. `PD-3.3` and `PD-3.4` rows with the tile, name, date, amount, and chip. `PD-3.5` "Sent" and "Held" chips. `PD-3.6` a held row shows "Review payment" under the date with the right size and color. `PD-3.7` and `PD-3.8` Reset demo and the loading and error states still work. `PD-4.1` to `PD-4.3` the empty card with "No payments yet" and "When you send money, it will show up here.", and not shown while loading or after an error. Update the old "No recent payments yet." test. Confirm they fail.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1, 4.2, 4.3_
  - [x] 5.2 Implement the Dashboard
    - `BalanceCard`, `ActionCard`, `PaymentList`, and `EmptyPayments` in `src/components/dashboard/`, and the page as an arrangement of them. Make task 5.1 pass.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1, 4.2, 4.3_

- [x] 6. Send money and the form reset
  - [x] 6.1 Write the Send money tests
    - `PD-5.1` the back link, the title, and the calm line with the shield-check icon. `PD-5.2` the fields, labels, and placeholders, and the full-width Continue. `PD-5.3` no stepper arrows. `PD-5.4` fill the form, then call `finishPayment`, then `clearPayment`, and show the page again: every field is empty and there is no error (a separate test for each way). `PD-5.5` the same after the Reset demo hook runs. Add a `flowVersion` stub to the shared state and the `SendMoneyForm` stub. Confirm the reset tests fail for the right reason.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_
  - [x] 6.2 Implement the Send money screen
    - `flowVersion` in `prototypeState` (bumped by `finishPayment` and `clearPayment`), `SendMoneyForm` in `src/components/`, and the page rendering it with `key={flowVersion}`. Make task 6.1 pass.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 7. Questions screen
  - [x] 7.1 Write the Questions tests
    - `PD-6.1` the amber banner for a new payee ("<amount> to someone new") and for a known payee. `PD-6.2` the "<n> of <count> answered" label and the progress bar. `PD-6.3` every question is still on one screen with one Continue (the existing tests stay green). `PD-6.4` Yes and No look chosen with a bold label as well as color. `PD-6.5` the reasons and answer notes stay. `PD-6.6` the "Got a message about it?" box on Yes. `PD-6.7` the "Talk to us" link. Confirm they fail.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_
  - [x] 7.2 Implement the Questions screen
    - Make task 7.1 pass.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

- [x] 8. Held screen and confirm dialog
  - [x] 8.1 Write the Held and dialog tests
    - `PD-7.1` to `PD-7.5` the hero, the card rows, "Call us first" as the one filled button with the number, "Cancel payment" as an outline button, "Release anyway" as a quiet link, and no second filled button. `PD-8.1` for a suspicious-message hold, "Release anyway" opens a dialog titled "Are you sure?" with the finding text. `PD-8.2` exactly two buttons, "Go back" and "Yes, send <amount>". `PD-8.3` Cancel payment and Call us first are still on the page behind it. `PD-8.4` focus moves into the dialog, and Escape closes it. `PD-8.5` the accessible name. `PD-8.6` only one filled red button in the app. `PD-8.7` there is no `/confirm-release` page. Update the tests that used the old route. Add stubs for `ConfirmReleaseDialog` and `confirmOpen` in `usePaymentActions`. Confirm they fail.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_
  - [x] 8.2 Implement the Held screen and the dialog
    - Restyle the Held screen, add `ConfirmReleaseDialog`, change `usePaymentActions`, and delete `src/app/confirm-release`. Make task 8.1 pass.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

- [x] 9. Sent and Cancelled screens
  - [x] 9.1 Write the Sent and Cancelled tests
    - `PD-9.1` the hero, "<amount> to <payee>", and the rows "New balance", "Date", and "Memo", with the seed payee Water Board. `PD-9.2` the balance and date come from the account summary, and a row is left out when its value is missing. `PD-9.3` no Memo row when the memo is empty. `PD-9.4` the Cancelled title appears exactly once and no other text repeats it. `PD-9.5` the note, the call button, and the back button. Add a `useSentDetails` stub. Confirm they fail.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [x] 9.2 Implement the Sent and Cancelled screens
    - `useSentDetails`, the restyled screens, and the single title on Cancelled. Make task 9.1 pass.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 10. Check a message form
  - [x] 10.1 Write the Check form tests
    - `PD-10.1` the back link, title, and line. `PD-10.2` the form fields, labels, hint, and placeholders in order. `PD-10.3` three chips "Real statement", "Dangerous link", and "Gift card ask" under "Try a sample". `PD-10.4` a chip fills the fields and runs the check once. `PD-10.5` the chips wrap, are at least 44 px tall, and keep the CM-12 sample content. Update the old sample label tests. Confirm they fail.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
  - [x] 10.2 Implement the Check form
    - Restyle `MessageChecker` and the Check page, and rename the sample labels. Make task 10.1 pass.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 11. Check results and the could-not-check state
  - [x] 11.1 Write the result tests
    - `PD-11.1` the banner for suspicious, could-not-check, sent, and none, and the order when more than one applies. `PD-11.2` and `PD-11.3` a row for each finding with its icon, chip tone, and sentence. `PD-11.4` the icons for code, links, phone, and gift cards, and no check mark anywhere. `PD-11.5` the Call us button as primary for a suspicious message and outline "Still unsure? Call us" otherwise. `PD-11.6` and `PD-11.7` the held-payment cancel button, the call line, and the CM-11 and SS-16 rules still hold (the existing tests stay green, with the changed clauses updated). `PD-12.1` to `PD-12.5` the amber banner, the two could-not-check rows, no rows for none, Call us and Try again, and Try again running the check again with the same code and message (API call count). Confirm they fail.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 12.1, 12.2, 12.3, 12.4, 12.5_
  - [x] 11.2 Implement the results
    - `Banner` and `FindingRow` in `MessageChecker`, `checkBanner`, `retry()` in `useMessageChecker`, and the buttons. Make task 11.1 pass.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 12. Page not found
  - [x] 12.1 Write the Not found tests
    - `PD-13.1` the hero with the map-question icon, the title, and the line. `PD-13.2` "Back to account" as a primary link to `/` and the outline `tel:` button. `PD-13.3` the header and the title. Add a `not-found.tsx` stub. Confirm they fail.
    - _Requirements: 13.1, 13.2, 13.3_
  - [x] 12.2 Implement the Not found page
    - Make task 12.1 pass.
    - _Requirements: 13.1, 13.2, 13.3_

- [x] 13. README
  - [x] 13.1 Write the README tests
    - `src/test/readme.test.ts` reads `README.md`: `PD-16.1` the five main headings in order, then "AI tools" last. `PD-16.3` the API section names Google Safe Browsing and the FCC data. `PD-16.4` the "Run it locally" section starts with https://scam-safe-banking.vercel.app. `PD-16.6` every payee name, amount, and sample label in the "Try it" scenarios exists in the seed data and the sample messages. `PD-16.7` the sub-headings and the links to `.kiro/specs`, `docs/ai-log`, and `src/test`. `PD-16.8` "Known gaps". `PD-16.9` the "AI tools" placeholder. `PD-16.10` every relative link points to something that exists. `PD-16.11` the Demo mode, Check a message, and Deploy information is still there. Confirm they fail.
    - _Requirements: 16.1, 16.3, 16.4, 16.6, 16.7, 16.8, 16.9, 16.10, 16.11_
  - [x] 13.2 Write the README
    - Rewrite `README.md` as in the design. Take the scenarios from the seed and the sample messages: a payment that goes straight through, a payment to someone new over $500 that is paused and held, a memo with a scam word, the three samples, `npm run demo:reported-number`, and Reset demo, each with the result a reviewer will see. Be accurate about known gaps. Leave the "AI tools" heading with a placeholder note. Make task 13.1 pass.
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7, 16.8, 16.9, 16.10, 16.11_

- [x] 14. AI log index
  - [x] 14.1 Write the index tests
    - `PD-17.1` and `PD-17.3` `docs/ai-log/README.md` links every log file in the folder and every link points to a file that exists. `PD-17.2` it says how the log is made. Confirm they fail.
    - _Requirements: 17.1, 17.2, 17.3_
  - [x] 14.2 Write the index
    - A short timeline in date order with one line and one link for each log file, and a note that a hook writes the log and some prompts were added by hand. Make task 14.1 pass.
    - _Requirements: 17.1, 17.2, 17.3_

- [x] 15. Final checkpoint
  - Run `npm run build`, `npm run lint`, and `npm test`; all must pass.
  - Take a headless Chrome screenshot of every screen at 375 px wide (for example `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --screenshot=/tmp/name.png --window-size=375,812 <url>`), with the dev server running and the demo seeded. View each next to its mockup and write down every difference that is on purpose. Do not commit the screenshots.
  - Check by eye that no chip or button label is cut off at 375 px.
  - Open the pull request for `feat/polish-and-docs` and push.

## Notes

- If time runs short, cut in this order: the AI log index (task 14), the three property tests (3.2, 3.3, 3.4), then the README "Try it" scenario test (the rest of task 13 stays). Do not cut the theme, the shared components, the three bug fixes, or the README itself.
- The failing-test commit for each pair must still pass `npm run lint` and `npm run build`. Add a stub in the same commit when a test needs a function that does not exist yet.
- Mockup text in square brackets is a placeholder. Use real seed data and the app's real copy.
- Where a mockup and an existing spec disagree, the existing spec wins. The table in the requirements lists each case.
- Review findings become tasks under a "Review fixes" heading in this file before they are fixed.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2", "3.3", "3.4"] },
    { "id": 6, "tasks": ["3.5"] },
    { "id": 7, "tasks": ["4.1"] },
    { "id": 8, "tasks": ["4.2"] },
    { "id": 9, "tasks": ["5.1"] },
    { "id": 10, "tasks": ["5.2"] },
    { "id": 11, "tasks": ["6.1"] },
    { "id": 12, "tasks": ["6.2"] },
    { "id": 13, "tasks": ["7.1"] },
    { "id": 14, "tasks": ["7.2"] },
    { "id": 15, "tasks": ["8.1"] },
    { "id": 16, "tasks": ["8.2"] },
    { "id": 17, "tasks": ["9.1"] },
    { "id": 18, "tasks": ["9.2"] },
    { "id": 19, "tasks": ["10.1"] },
    { "id": 20, "tasks": ["10.2"] },
    { "id": 21, "tasks": ["11.1"] },
    { "id": 22, "tasks": ["11.2"] },
    { "id": 23, "tasks": ["12.1"] },
    { "id": 24, "tasks": ["12.2"] },
    { "id": 25, "tasks": ["13.1"] },
    { "id": 26, "tasks": ["13.2"] },
    { "id": 27, "tasks": ["14.1"] },
    { "id": 28, "tasks": ["14.2"] },
    { "id": 29, "tasks": ["15"] }
  ]
}
```
