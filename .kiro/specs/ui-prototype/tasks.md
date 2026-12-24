# UI prototype — tasks

## Design system

- [ ] UP-T1: Create `src/app/theme.ts` — Harborlight Mantine theme (navy, amber, 18px base, lg button default)
- [ ] UP-T2: Apply theme in `layout.tsx` via `MantineProvider`; set `mantineHtmlProps` on `<html>`
- [ ] UP-T3: Create `.kiro/steering/ui.md` — Mantine component usage guide

## Fake data and pure functions

- [ ] UP-T4: Create `src/lib/prototypeData.ts` — fake payees, sent-message log, recent payments
- [ ] UP-T5: Create `src/lib/pauseRule.ts` — pure pause rule function (no DB, no side effects)
- [ ] UP-T6: Create `src/lib/messageCheck.ts` — pure fake message check function (no API calls)

## Screens

- [ ] UP-T7: Dashboard (`/`) — balance, recent payments, Send money button, Check a message link
- [ ] UP-T8: Send money (`/send`) — payee select, amount, memo, pause rule on submit
- [ ] UP-T9: Scam questions (`/questions`) — 4 yes/no questions, inline message check offer on Q1 yes
- [ ] UP-T10: Payment held (`/held`) — amber alert, three options, suspicious-message variant text
- [ ] UP-T11: Confirm release (`/confirm-release`) — amber alert, send anyway, cancel, call
- [ ] UP-T12: Payment sent (`/sent`) — confirmation, back to account
- [ ] UP-T13: Check a message (`/check`) — code input, message textarea, results, cancel held payment button

## State

- [ ] UP-T14: Create `src/lib/prototypeState.ts` (or React context) — shared payment/check state across screens

## Tests

- [ ] UP-T15: Unit tests for `pauseRule.ts` — all branches (new payee + amount, keywords, low-risk pass-through)
- [ ] UP-T16: Unit tests for `messageCheck.ts` — matching code, unrecognised code, no code, flagged URL
- [ ] UP-T17: Navigation smoke tests — low-risk flow reaches /sent; high-risk flow reaches /questions; suspicious message reaches /held

## Done criteria

Build, lint, and all tests pass. A reviewer can click through the full flow from Dashboard to Payment sent (low-risk), Dashboard to Payment held (high-risk), and Dashboard to Check a message (all three result types).
