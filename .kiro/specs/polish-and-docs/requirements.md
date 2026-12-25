# Requirements Document

## Introduction

This is the last spec before submission. It does two things: a visual pass that makes every screen match the mockups in `docs/design/mockups`, and the documentation a reviewer reads first (the README, and an index for the AI log). It also fixes three bugs found in review: the Send money form keeps its old values after a payment or a reset, the Payment cancelled screen shows its heading twice, and status badges are cut off on a 375 px wide screen.

The mockups show the look, not the content. Square brackets in them are placeholders, so every screen uses the real seed data and the app's real copy. Where a mockup and an existing spec disagree on behavior or wording, the existing spec wins. The theme comes first, so that every later screen carries it.

Requirement IDs use the `PD-` prefix. Requirement N has the ID `PD-N`, and its criteria are `PD-N.1`, `PD-N.2`, and so on. Tests start with the criterion ID, for example `PD-14.2:`.

Out of scope: new product behavior, the Security review (rate limiting, sign-in, ownership checks), Spanish, and a dark theme.

### Where the mockups and the specs disagree

The specs win in each of these. The mockup's look is kept and its words or flow are not.

| Mockup | What the app does instead | Why |
|---|---|---|
| 04: one question at a time, "Question 2 of 4", "Next question" | All questions stay on one screen with the Continue button. The progress bar shows how many are answered. | UP-09 and UP-10 define one screen with Continue. |
| 06, 07, 11: "That's how most scams start", "looked like a scam", "This looks like a scam" | The existing calm wording: the hold reason text, the finding text, and "This message shows warning signs". | `product.md`: calm and direct, no alarm language. |
| 06: "Send it anyway" | "Release anyway", as a quiet link. | UP-15 names the three options. |
| 07: two buttons, "Go back" and "Yes, send" | Those two buttons only. The dialog opens over the Held_Screen, where Cancel payment and Call us first are still visible, so the three options UP-15 and UP-18 require stay one tap away. | UP-18 needs all three options, and four buttons is too much for someone already worried. |
| 11, 12, 13: rows "Not a Harborlight number", "No links found", "This is our number", "No numbers found" | Not shown. | CM-3.5 skips the bank's own number, and CM-11.4 and CM-11.5 show nothing for no links or no numbers. |
| 12: a check mark on "We found this code" | A file icon with no check mark. | CM-11.11: no check marks in check results. |
| 11: "We never say a message is safe. When in doubt, call." | The existing line "If something still doesn't feel right, call us on 1-800-555-0199." | CM-11.6 limits where the word "safe" can appear. |
| 08: a "New balance" row and "Date" | Both are shown, from the account summary. | They exist in real data, so they are kept. |

### Assumptions

- The mockup images are 750 px wide, which is a 375 px screen at 2x. The 375 px width is the target for every screen.
- The brand colors come from the mockups: navy `#042C53`, teal `#1D9E75`, page background `#F4F6F9`, amber and red as soft tinted surfaces with dark text. This replaces the old navy `#1B3A5C` and amber `#E8A838` in `ui.md`.
- Initials come from the account's real owner name through the account summary API, so they are not typed into a component.
- The README has the five main headings the brief asks for, in order. The other sections you asked for sit under them as sub-headings. The "AI tools" section is a placeholder heading at the end that you write yourself.
- The live link is https://scam-safe-banking.vercel.app.
- The Send money form bug is most likely caused by Next.js keeping a page's state when you leave it (`cacheComponents` is on). The design confirms the cause before fixing it.

## Glossary

- **Theme**: The Mantine theme in `src/app/theme.ts` and the color constants it uses.
- **Tone**: One of sent (green), held (amber), danger (red), info (blue), neutral (grey), teal (accent). Each is a pair of dark text on a light background.
- **Chip**: A small label with a Tone, used for payment status, check findings, and sample messages.
- **App_Header**: The navy bar at the top of every screen, with the logo, the bank name, and the initials.
- **Logo_Mark**: The Tabler bank icon in teal, used in the App_Header and in the favicon.
- **Initials**: The first letters of the first and last name in the account owner's name.
- **Dashboard**, **Send_Form**, **Questions_Screen**, **Held_Screen**, **Sent_Screen**, **Cancelled_Screen**, **Check_Screen**, **Not_Found_Screen**: The screens at `/`, `/send`, `/questions`, `/held`, `/sent`, `/cancelled`, `/check`, and any unknown address.
- **Confirm_Dialog**: The dialog that opens over the Held_Screen before a payment held for a suspicious message is released.
- **Mockup**: A PNG in `docs/design/mockups`.
- **Seed_Data**: The fictional account, payees, payments, and sent messages restored by Reset demo.
- **README**: `README.md` at the repository root.
- **AI_Log_Index**: `docs/ai-log/README.md`.

## Requirements

### Requirement 1: Theme and icons

**User Story:** As a reviewer, I want one theme that gives every screen the same look, so that the app reads as one product.

#### Acceptance Criteria

1. THE Theme SHALL define navy `#042C53` as the primary color, teal `#1D9E75` as the accent, `#F4F6F9` as the page background, and white cards with corners of 12 to 16 px.
2. THE Theme SHALL define the Tones as dark text on a light background, and every Tone pair and every text color on its background SHALL have a contrast ratio of at least 4.5 to 1.
3. THE Theme SHALL use red only for danger: the confirm button that sends a flagged payment, flagged findings, and error messages.
4. THE Theme SHALL use amber only as a background or border with dark text on top. THE "Review payment" text on a white row SHALL use a dark amber-brown that passes the contrast ratio in PD-1.2.
5. THE Theme SHALL keep body text at 18 px or larger and every button, link, and answer option at least 44 px tall.
6. THE Theme SHALL set the Chip styles once, so that no screen sets its own Chip colors.
7. THE app SHALL use only Tabler outline icons from `@tabler/icons-react`.
8. THE `ui.md` steering file SHALL list the new colors and replace the old navy and amber values.
9. THE `product.md` steering file SHALL list `PD-` in the requirement ID prefixes, and THE `conventions.md` steering file SHALL list `polish` as a commit scope.

### Requirement 2: App shell, logo, favicon, and page titles

**User Story:** As Margaret, I want every screen to look like the same bank and tell me who I am signed in as, so that I know I am in the right place.

#### Acceptance Criteria

1. THE App_Header SHALL be a navy bar on every screen, with the Logo_Mark in teal, the text "Harborlight Bank" in white that links to the Dashboard, and a teal circle with the Initials on the right.
2. THE Initials SHALL come from the owner name in the account summary, so that Margaret Chen shows as "MC".
3. THE account summary API SHALL return the owner name as `ownerName` and no other new field.
4. WHILE the owner name has not loaded, or IF the account summary cannot be loaded, THE App_Header SHALL show no Initials and no placeholder letters.
5. THE Initials circle SHALL have the accessible name of the owner's full name.
6. THE app SHALL show the Logo_Mark as the favicon, as a navy rounded square with the teal Logo_Mark, replacing the default favicon.
7. THE Dashboard page title SHALL be "Harborlight Bank". EVERY other screen's page title SHALL be its name followed by " · Harborlight Bank", with these names: Send money, Before you send, Payment on hold, Payment sent, Payment cancelled, Check a message, Page not found, and Health check.

### Requirement 3: Dashboard (mockup 01)

**User Story:** As Margaret, I want to see my balance, my actions, and my recent payments at a glance, so that I know where I stand.

#### Acceptance Criteria

1. THE Dashboard SHALL show a navy balance card with "Welcome back, " and the first name from the owner name, the "Demo" Chip, the balance in large white text, and "Available balance".
2. THE Dashboard SHALL show two action cards side by side below the balance card: "Send money" with a paper-plane icon on a white card, and "Check a message" with a shield-check icon on a teal tinted card. Each card SHALL be a link of at least 44 px tall.
3. THE Dashboard SHALL show the recent payments in one card titled "Recent payments", one row per payment, with an initials tile, the payee name, the date, the amount aligned right, and a status Chip.
4. THE initials tile SHALL show the first letters of the first two words of the payee name, or the first two letters of a one-word name, in uppercase, on a tile that is tinted by the payment's Tone.
5. THE status Chip SHALL read "Sent" in the sent Tone or "Held" in the held Tone, in sentence case.
6. WHEN a payment is held, THE row SHALL show "Review payment" as a link-style button under the date, at least 44 px tall, that opens the Held_Screen as in SS-14.5.
7. THE Dashboard SHALL keep the Reset demo button and its help line below the cards while demo mode is on.
8. THE Dashboard SHALL keep its loading and error states from SS-11, in the new style.

### Requirement 4: Dashboard with no payments (mockup 02)

**User Story:** As a reviewer opening a fresh account, I want an empty Dashboard that still looks finished, so that nothing looks broken.

#### Acceptance Criteria

1. WHEN the account summary has no recent payments, THE Dashboard SHALL show, in place of the payments card, a card with a receipt icon, the title "No payments yet", and the line "When you send money, it will show up here."
2. THE empty state SHALL replace the earlier text "No recent payments yet.", and the tests for it SHALL be updated.
3. WHILE the account summary is loading or has failed, THE Dashboard SHALL NOT show the empty state.

### Requirement 5: Send money (mockup 03) and the form reset

**User Story:** As Margaret, I want a calm, clear form that starts empty every time, so that an old payment cannot leak into a new one.

#### Acceptance Criteria

1. THE Send_Form SHALL show the arrow link "Back to account", the title "Send money", and, under the title, the line "We'll check anything unusual before it goes." with a shield-check icon.
2. THE Send_Form SHALL show its fields in one white card: "Who are you paying?" with the placeholder "Choose a payee", "Amount" with a "$" in front and the placeholder "0.00", "What's this payment for?" with the placeholder "Optional memo", and a full-width primary "Continue" button.
3. THE amount field SHALL have no stepper arrows.
4. WHEN a payment has been sent, cancelled, or discarded, and Margaret opens the Send_Form again, THE Send_Form SHALL show every field empty and no error message.
5. WHEN Reset demo runs, THE Send_Form SHALL show every field empty and no error message the next time it is opened.

### Requirement 6: Questions screen (mockups 04 and 05)

**User Story:** As Margaret, I want the questions to feel quick and clear, so that I answer them honestly.

#### Acceptance Criteria

1. THE Questions_Screen SHALL start with an amber banner with a hand icon, the title "We paused this payment", and the line "<amount> to <payee>. A few quick questions first.", where the payee is the payee's name, or "someone new" for a new payee, and the amount is formatted from cents.
2. THE Questions_Screen SHALL show a progress label "<n> of <count> answered", where the count is the number of questions, with the label "A quick check" on the right, and a teal progress bar that fills as questions are answered.
3. THE Questions_Screen SHALL keep every question on one screen with one Continue button, as UP-09 and UP-10 require, and SHALL NOT show one question at a time.
4. THE Questions_Screen SHALL show each question in a white card with large Yes and No options. THE chosen option SHALL have a navy border and a light blue fill, and SHALL NOT rely on color alone.
5. THE Questions_Screen SHALL keep the "Why we're asking" reasons from UP-09a and the answer notes from SS-16, styled to match.
6. WHEN Margaret answers Yes to the first question, THE Questions_Screen SHALL show a teal box with the title "Got a message about it?" and the line "Paste it and we'll check it before you go on.", followed by the message check from Requirement 10 inside the question's card.
7. THE Questions_Screen SHALL show the link "Talk to us: 1-800-555-0199" with a phone icon under the card, as a `tel:` link of at least 44 px tall, with the number from `src/lib/bank.ts`.

### Requirement 7: Held screen (mockup 06)

**User Story:** As Margaret, I want a held payment to feel safe and clear about what to do next, so that I call us first.

#### Acceptance Criteria

1. THE Held_Screen SHALL show an amber circle with a hand icon, the title "We're holding this payment", and the line "Your money hasn't left your account."
2. THE Held_Screen SHALL show a white card with the rows "To" with the payee and "Amount" with the amount, and the hold reason text and findings from UP-15 and UP-16 in an amber box.
3. THE Held_Screen SHALL show "Call us first" as the one primary button, a `tel:` link with a phone icon, followed by the note "Or use the number on the back of your card."
4. THE Held_Screen SHALL show "Cancel payment" as an outline button, and "Release anyway" as a quiet underlined link below it.
5. THE Held_Screen SHALL NOT show a second filled button.

### Requirement 8: Confirm dialog before releasing (mockup 07)

**User Story:** As Margaret, I want one clear last chance before sending a payment I was warned about, with only two choices, so that I decide calmly.

#### Acceptance Criteria

1. WHEN Margaret chooses "Release anyway" on a payment held for a suspicious message, THE Confirm_Dialog SHALL open over the Held_Screen, with the page dimmed behind it, as a white card with a red-tinted circle and an alert icon, the title "Are you sure?", and the finding text from UP-18.
2. THE Confirm_Dialog SHALL show exactly two buttons: "Go back" as an outline button that closes the dialog, and "Yes, send <amount>" as a filled red button.
3. THE Held_Screen behind the dialog SHALL still show "Cancel payment" and "Call us first", so that send, cancel, and call are all available as UP-18 requires.
4. THE Confirm_Dialog SHALL move focus into the dialog when it opens, keep focus inside it, and close when Escape is pressed, returning focus to "Release anyway".
5. THE Confirm_Dialog SHALL have the accessible name "Are you sure?".
6. THE "Yes, send" button SHALL be the only filled red button in the app.
7. THE address `/confirm-release` SHALL no longer be a screen, and the Not_Found_Screen SHALL answer it.

### Requirement 9: Sent and Cancelled screens (mockups 08 and 09) and the double heading

**User Story:** As Margaret, I want a clear last screen that says what happened once, so that I trust it.

#### Acceptance Criteria

1. THE Sent_Screen SHALL show a green circle with a check-circle icon, the title "Payment sent", the line "<amount> to <payee>", and a white card with the rows "New balance", "Date", and "Memo", and a primary "Back to account" button.
2. THE "New balance" and "Date" rows SHALL come from the account summary, with the date from the payment's entry in the recent payments, and a row SHALL be left out when its value is not available.
3. THE "Memo" row SHALL be left out when the payment has no memo.
4. THE Cancelled_Screen SHALL show a blue circle with an x-circle icon, the title "Payment cancelled" once, and the line "Nothing was sent. Your balance hasn't changed.", and no other text that repeats the title.
5. THE Cancelled_Screen SHALL show a teal note "Good call. If someone is pressuring you, it's always OK to stop and talk to us.", a primary "Call 1-800-555-0199" `tel:` button with a phone icon, and an outline "Back to account" button.

### Requirement 10: Check a message (mockup 10)

**User Story:** As Margaret, I want to paste a message and check it in a few taps, so that I can decide what to do.

#### Acceptance Criteria

1. THE Check_Screen SHALL show the arrow link "Back to account", the title "Check a message", and the line "Got a text or email that says it's from us? Paste it here and we'll look it over."
2. THE Check_Screen SHALL show its form in one white card: "The message" with the placeholder "Paste the whole message…", "Reference code" with the hint "(if it has one)" and the placeholder "HBL-2026-…", and a full-width primary "Check this message" button.
3. THE Check_Screen SHALL show "Try a sample" under the button, with three Chips: "Real statement", "Dangerous link", and "Gift card ask".
4. WHEN Margaret chooses a Chip, THE Check_Screen SHALL fill in the code and message and run the check once, as CM-12.2 requires.
5. THE sample Chips SHALL wrap onto a second line when they do not fit, SHALL be at least 44 px tall, and SHALL keep the sample content from CM-12.

### Requirement 11: Check results (mockups 11 and 12)

**User Story:** As Margaret, I want each finding on its own row with a plain label, so that I can see what was found and what it means.

#### Acceptance Criteria

1. THE Check_Screen SHALL show one banner above the findings, chosen in this order: a red-tinted banner with an alert icon, the title "This message shows warning signs", and the line "Don't click links or call numbers in it." when the message is suspicious; otherwise an amber banner as in Requirement 12 when a check could not be made; otherwise a green banner with the title "We found this code in our records" and the line "That doesn't make the message safe on its own." when the code was sent; otherwise no banner.
2. THE Check_Screen SHALL show each finding as a row with an icon, a Chip, and the sentence from the verdict table in `messageFindingText.ts`: the code finding, the link finding, the phone finding, the scam-word notes, and, for a sent code, the sent date and subject and the match prompt.
3. THE Chip Tones SHALL be: danger for a flagged link and for no record or no reference code, held for a note about gift cards or crypto or about being rushed, sent for a code we sent, info for a finding that found nothing or could not be checked, and neutral otherwise.
4. THE finding icons SHALL be: a file-search icon for the code finding, a link icon for the link finding, a phone icon for the phone finding, and a gift icon for the gift-card note. No finding SHALL use a check-mark icon.
5. THE Check_Screen SHALL show "Call us: 1-800-555-0199" as a primary `tel:` button when the message is suspicious, and "Still unsure? Call us" as an outline `tel:` button otherwise.
6. THE Check_Screen SHALL keep "Cancel my held payment" when a payment is held and the message is suspicious, and the line from CM-11 that tells her to call if something still doesn't feel right.
7. THE Check_Screen SHALL keep all the rules in CM-11.3 to CM-11.12 and SS-16, including that no text calls a message, link, or number safe.

### Requirement 12: When a check could not be made (mockup 13)

**User Story:** As Margaret, I want a clear message when a service was down, so that I do not read a missing result as a good result.

#### Acceptance Criteria

1. WHEN the link verdict or the phone verdict is `could-not-check` and the message is not suspicious, THE Check_Screen SHALL show an amber banner with a cloud-off icon, the title "We couldn't finish every check", and the line "Treat this message with care until you've talked to us."
2. THE Check_Screen SHALL show a row "Couldn't check links right now" with the line "Don't open them until you're sure." for a link verdict of `could-not-check`, and a row "Couldn't check phone numbers right now" with the line "Don't call them until you're sure." for a phone verdict of `could-not-check`.
3. THE Check_Screen SHALL NOT show a row for links when there are none, or for phone numbers when there are none.
4. THE Check_Screen SHALL show "Call us: 1-800-555-0199" as a primary button and "Try again" as an outline button.
5. WHEN Margaret chooses "Try again", THE Check_Screen SHALL run the check again with the same code and message.

### Requirement 13: Page not found (mockup 14)

**User Story:** As Margaret, I want a friendly page when a link is wrong, so that I can get back.

#### Acceptance Criteria

1. WHEN an address matches no screen, THE Not_Found_Screen SHALL show a blue circle with a map-question icon, the title "We can't find that page", and the line "The link may be old or typed wrong."
2. THE Not_Found_Screen SHALL show "Back to account" as a primary button that links to the Dashboard, and "Call 1-800-555-0199" as an outline `tel:` button with a phone icon.
3. THE Not_Found_Screen SHALL use the App_Header and the page title from PD-2.7.

### Requirement 14: Chips wrap and use sentence case

**User Story:** As Margaret, I want every label to be fully readable on my phone, so that nothing important is cut off.

#### Acceptance Criteria

1. THE Theme SHALL let a Chip's text wrap onto more lines and let the Chip grow in height, with no fixed height, no ellipsis, and no hidden overflow, at a screen 375 px wide with 18 px text.
2. EVERY Chip label in the app SHALL be in sentence case: the first letter a capital, the rest lower case except for names and the abbreviation FCC, with no CSS upper-casing.
3. A test SHALL fail if a Chip's styles set `white-space: nowrap`, `text-overflow: ellipsis`, a fixed `height`, or `text-transform: uppercase`, or if any Chip label defined in the code is not in sentence case.
4. A test SHALL render every Chip label in the app and confirm that the rendered text equals the full label.
5. THE Chip labels in the verdict tables, the status Chips, and the sample Chips SHALL all pass these tests.

### Requirement 15: Visual checks

**User Story:** As a reviewer, I want proof that the screens match the mockups, so that I do not have to take it on trust.

#### Acceptance Criteria

1. THE project SHALL have a render test for each Mockup screen that checks its text, icons, and button hierarchy against the criteria in Requirements 2 to 13, with real seed data.
2. THE existing tests for contrast, text size, touch targets, and color-only signals SHALL cover the new Tones, Chips, banners, and buttons.
3. THE last task SHALL record a manual check of every screen at 375 px width against its Mockup, and SHALL list any difference that is on purpose.

### Requirement 16: README

**User Story:** As a reviewer, I want a README that answers what I need to know in the order I need it, so that I can judge the project quickly.

#### Acceptance Criteria

1. THE README SHALL have these five main headings, in this order: "What and why", "APIs and how they help", "Run it locally", "Product decisions", and "What I'd change with more time".
2. THE "What and why" section SHALL say what the app is, who it is for, the problem, and that it is a fictional demo.
3. THE "APIs and how they help" section SHALL cover Google Safe Browsing and the FCC complaints data: what each is used for, what it adds to the result, its limit, and what the app does when it is down or has no key.
4. THE "Run it locally" section SHALL start with the live link https://scam-safe-banking.vercel.app, then give the commands to run it, the environment variables, and the deploy steps.
5. THE "Run it locally" section SHALL have a "Try it" sub-section with these scenarios, each with the expected result: a payment that goes straight through, a payment to someone new over $500 that is paused and held, a memo with a scam word, the three sample messages, the live "reported" number from `npm run demo:reported-number`, and Reset demo.
6. THE names and amounts in the "Try it" scenarios SHALL exist in the Seed_Data and in the sample message labels, and a test SHALL check this.
7. THE "Product decisions" section SHALL summarize the main decisions, link to `docs/decisions.md`, and have sub-sections "How I worked with Kiro" and "Specs, AI log, and tests" with working links to `.kiro/specs`, `docs/ai-log`, and `src/test`.
8. THE "What I'd change with more time" section SHALL list what was deferred, including the items already in the README, and have a "Known gaps" sub-section.
9. THE README SHALL end with a heading "AI tools" that holds only a placeholder note for the author to fill in.
10. EVERY link in the README to a file or folder in the repository SHALL point to something that exists, and a test SHALL check this.
11. THE README SHALL keep the existing Demo mode, Check a message, and Deploy information, moved under the headings above.

### Requirement 17: AI log index

**User Story:** As a reviewer, I want a short timeline of the AI log, so that I can find the part that matters.

#### Acceptance Criteria

1. THE AI_Log_Index SHALL have a short timeline of the project, in date order, with one line for each log file in `docs/ai-log` and a link to it.
2. THE AI_Log_Index SHALL say how the log is made: a hook adds each prompt and its outcome, and some prompts were added by hand where the hook did not run.
3. EVERY log file in `docs/ai-log` SHALL be linked from the AI_Log_Index, and EVERY link SHALL point to a file that exists. A test SHALL check both.
