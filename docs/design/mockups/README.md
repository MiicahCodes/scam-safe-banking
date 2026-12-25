# Harborlight visual mockups

These are rough visual mockups to use as the design target for the polish pass. They show the look, not the exact content. Each screen is 375 px wide (mobile). The images are in this folder. Kiro builds its own components from them.

Text in square brackets is a placeholder. Use the app's real seed data, question text and copy. Where a mockup and the specs disagree on behaviour, the specs win.

| File | Screen |
| --- | --- |
| 01-dashboard.png | Dashboard: navy balance card, two action cards, payments with initials tiles and status chips (held is amber with Review payment) |
| 02-dashboard-empty.png | Dashboard with no payments yet |
| 03-send-money.png | Send money: calm line under the title, $ in front of amount, no stepper arrows |
| 04-paused-question.png | Paused payment: amber banner, Question x of 4 with a progress bar, big Yes/No |
| 05-contacted-first-inline-check.png | Yes to the contacted first question opens the inline message check |
| 06-held.png | Held payment: call first, cancel, send anyway as a quiet link |
| 07-release-confirm.png | Extra confirm before sending anyway after a suspicious message check |
| 08-sent.png | Payment sent |
| 09-cancelled.png | Payment cancelled |
| 10-check-message.png | Check a message: input and sample chips |
| 11-check-result-scam.png | Result: looks like a scam, one row per finding |
| 12-check-result-sent-by-us.png | Result: the code matches a message we sent, plus the "does it match" prompt |
| 13-check-result-could-not-check.png | Result: a service could not be reached |
| 14-not-found.png | 404 page |

Style notes: brand navy #042C53, teal accent #1D9E75, amber for held or warning, red only for danger, light grey page (#F4F6F9) with white cards, 12–16 px corners, large text and high contrast for older customers. Status labels are in sentence case and wrap instead of being cut off. Icons are Tabler outline; @tabler/icons-react matches them in the app.

These mockups were made with Claude as a design reference. Kiro specs and builds the real UI.
