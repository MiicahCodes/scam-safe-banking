# Design Document

## Overview

This design gives every screen the look in `docs/design/mockups`, fixes three bugs, and writes the README and the AI log index. The order of work matters. The theme and a small set of shared components come first, so that each screen is then mostly a rearrangement of parts that already look right.

Behavior and wording do not change unless a requirement says so. Where a mockup disagrees with an existing spec, the spec wins (see the table in the requirements).

### Key decisions

| Decision | Choice | Why |
|---|---|---|
| Where colors live | `src/lib/colors.ts` holds the palette and the Tones. `theme.ts` builds the Mantine theme from it. Screens never write a color. | One place to change, and the contrast test reads the same values. |
| Chips | One `StatusChip` component over Mantine's `Badge`, with a `tone` prop. The theme removes Badge's fixed height, ellipsis, and no-wrap. | Fixes the cut-off labels everywhere at once (PD-14). |
| Shared parts | `Banner`, `ScreenHero`, `DetailRows`, `FindingRow`, `StatusChip`, `PhoneButton`, `AppHeader`. | The mockups repeat these shapes on most screens. |
| Confirm step | A Mantine `Modal` on the Held screen. The `/confirm-release` page is deleted. | The held screen must stay visible behind it so Cancel and Call are still on screen (PD-8.3). |
| Send form reset | The Send page renders the form with `key={flowVersion}`. The shared state bumps `flowVersion` when a payment is sent, cancelled, or discarded, and on Reset demo. | The cause is Next.js `cacheComponents`, which keeps a hidden page's state. A changed `key` remounts the form even then. |
| Page titles | A root title template `%s · Harborlight Bank`, and a tiny `layout.tsx` with a `metadata` export in each screen's folder. | The pages are client components and cannot export `metadata`. A layout beside them can. |
| Initials | `AppHeader` loads the account summary once and shows initials from `ownerName`. | The real owner name is in the database. The header sits in the root layout, so it fetches for itself. |
| Favicon | `src/app/icon.svg` replaces `favicon.ico`. | Next.js picks up `icon.svg` by convention. |
| Visual check | Headless Chrome screenshots at 375 px, compared with the mockups by eye in the last task. | No browser test tool is installed, and Chrome is. |

### The send form bug

`next.config.ts` turns on `cacheComponents`. Next.js then keeps a page mounted but hidden when you leave it, so its `useState` values survive (see `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md`). `useSendMoneyForm` holds the form in local state, so the old payee, amount and memo come back. A `key` that changes remounts the component, which clears the state.

## Architecture

```mermaid
graph TD
    Colors["colors.ts: palette and Tones"] --> Theme["theme.ts: Mantine theme (Chip, Button, Alert, SegmentedControl)"]
    Theme --> Shared["Shared components: StatusChip, Banner, ScreenHero, DetailRows, FindingRow, PhoneButton, AppHeader"]
    Shared --> Screens["Screens: Dashboard, Send, Questions, Held (+ Confirm dialog), Sent, Cancelled, Check, Not found"]
    Lib["lib helpers: initials, answeredProgress, checkBanner, verdict tables"] --> Screens
    State["prototypeState: flowVersion"] --> Screens
    Docs["README.md, docs/ai-log/README.md"]
```

## Components and Interfaces

### Colors and theme

`colors.ts` exports the palette and the Tones. The values are sampled from the mockups. The contrast test checks every pair, so any value that fails is adjusted.

| Name | Background | Text |
|---|---|---|
| sent | `#EAF3DE` | `#27500A` |
| held | `#FAEEDA` | `#633806` |
| danger | `#FCEBEB` | `#791F1F` |
| info | `#E6F1FB` | `#0C447C` |
| teal | `#E1F5EE` | `#085041` |
| neutral | `#EEF0F3` | `#343A40` |

Other constants: `BRAND_NAVY` `#042C53`, `BRAND_TEAL` `#1D9E75`, `PAGE_BACKGROUND` `#F4F6F9`, `REVIEW_LINK_COLOR` `#854F0B` (amber-brown text on white), and the red for the one danger button.

`theme.ts` changes:
- A `harbor-navy` ramp around `#042C53` and a `harbor-teal` ramp around `#1D9E75`. The old `harbor-amber` ramp goes, because amber now appears only as the `held` Tone.
- `defaultRadius` 12 px, with `lg` 16 px for cards. Body background `#F4F6F9`.
- `Badge`: `variant` names are the Tone names. Styles set `height: auto`, `minHeight: 28px`, `whiteSpace: normal`, `overflow: visible`, `textOverflow: clip`, `textTransform: none`, and the same on the inner label, with `lineHeight: 1.3` and padding so wrapped text looks right.
- `Alert` keeps its amber default for any alert left; most screens use `Banner`.
- `SegmentedControl`: full width, 2 px border, rounded, 44 px labels, the sliding indicator hidden. The chosen option gets a navy border and `info` fill from a small CSS module (`src/app/harbor.module.css`, selector `[data-active]`), plus a bold label so it never relies on color.
- `NumberInput`: `hideControls` by default, so there are no stepper arrows.

### Shared components (`src/components/`)

| Component | Props | Used by |
|---|---|---|
| `StatusChip` | `tone`, `children` | Dashboard rows, check findings, sample chips |
| `Banner` | `tone`, `icon`, `title`, `children?`, `role?` | Questions, check results |
| `ScreenHero` | `tone`, `icon`, `title`, `subtitle?` | Held, Sent, Cancelled, Not found |
| `DetailRows` | `rows: { label, value }[]` | Held, Sent |
| `FindingRow` | `icon`, `tone`, `label`, `children` | Check results |
| `PhoneButton` | `variant`, `label` | Held, Cancelled, Not found, Check results |
| `AppHeader` | none | Root layout |
| `ProgressLabel` | `answered`, `total` | Questions |

`PhoneButton` is a Mantine `Button component="a"` with `href={BANK_PHONE_HREF}`, the Tabler phone icon, and `mih={44}`. On the Held screen it reads "Call us first" with the number on a second line, so UP-15's "shows the number" still holds. `CallUsCard` is reduced to the note "Or use the number on the back of your card." under that button, and the "Talk to us" link on the Questions screen is the `PhoneButton` in its link form.

### Pure helpers (`src/lib/`)

```ts
// initials.ts
export function ownerInitials(name: string): string;   // "Margaret Chen" -> "MC"
export function payeeTileInitials(name: string): string; // "Water Board" -> "WB", "Corner" -> "CO"

// answeredProgress.ts
export function answeredProgress(answers: Answers, questionIds: string[]): { answered: number; total: number; percent: number };

// messageFindingText.ts (additions)
export function checkBanner(result: MessageCheckResult): { tone: Tone; icon: "alert" | "cloud-off" | "file-search"; title: string; text: string } | null;
```

`ownerInitials` takes the first letter of the first word and of the last word (one letter for a one-word name), in uppercase. `payeeTileInitials` takes the first letters of the first two words, or the first two letters of a single word. Both return an empty string for an empty name.

`checkBanner` implements the order in PD-11.1: suspicious, then could-not-check, then sent, then `null`. The verdict tables become `{ label, tone, sentence }` records (the old `icon` key goes, because the row icon now depends on the kind of finding). A new `VERDICT_TONES` check keeps the Tone choice in the table, as PD-11.3 lists.

### Screens

- **Root layout**: `AppShell` with a navy header that holds `AppHeader`. Title template and default title are set here. `favicon.ico` is deleted and `icon.svg` added.
- **Per-screen titles**: `src/app/{send,questions,held,sent,cancelled,check,health}/layout.tsx`, each a three-line server component that exports `metadata` and returns `children`. `src/app/not-found.tsx` exports its own full title, because the template does not apply to a file in the same folder as the root layout.
- **Dashboard (`app/page.tsx`)**: arranges `BalanceCard`, two `ActionCard` links, and either `PaymentList` (rows with a tile, name, date, amount, `StatusChip`, and the "Review payment" button) or `EmptyPayments`. The three small parts live in `src/components/dashboard/`.
- **Send (`app/send/page.tsx`)**: reads `flowVersion` and renders `<SendMoneyForm key={flowVersion} />`. The form moves to `src/components/SendMoneyForm.tsx`.
- **Questions**: the amber `Banner` with the hand icon, `ProgressLabel` and a Mantine `Progress` bar, each question in a card, the teal inline box, and the "Talk to us" link. All questions stay on one screen.
- **Held**: `ScreenHero`, `DetailRows`, the reason box, `PhoneButton`, "Cancel payment", the quiet "Release anyway" link, and `ConfirmReleaseDialog`.
- **Confirm dialog**: `src/components/ConfirmReleaseDialog.tsx`, a Mantine `Modal` with `title="Are you sure?"`, a red-tinted icon circle, the finding text, "Go back", and "Yes, send <amount>" (the only `color="red"` filled button). `usePaymentActions` gains `confirmOpen`, `openConfirm`, and `closeConfirm`, and `release()` opens the dialog for a suspicious-message hold instead of navigating. `src/app/confirm-release/page.tsx` and its tests are deleted.
- **Sent**: `ScreenHero` and `DetailRows`. A small `useSentDetails` hook reads the account summary and finds the payment by id in the recent payments for the date, and takes the new balance. A row whose value is missing is left out.
- **Cancelled**: `ScreenHero` with the single title and the new subtitle, the teal note, and two buttons. The old message line that repeated the title is removed.
- **Check**: the form card and "Try a sample" chips, then the results: `Banner` from `checkBanner`, a `FindingRow` for the code, the links, the phone numbers and each scam-word note, the match prompt box, and `PhoneButton`. "Try again" calls `retry()` in `useMessageChecker`, which runs the check again with the code and message already in state. Sample labels become "Real statement", "Dangerous link", and "Gift card ask".
- **Not found**: `ScreenHero`, "Back to account", and a `PhoneButton`.

### API change

`AccountSummary` gains `ownerName: string`, read from the existing `Account.ownerName` column in `getAccountSummary`. The route test that checks the exact keys is updated.

### Shared state change

`prototypeState` gains `flowVersion: number`. `finishPayment` and `clearPayment` increment it. `useResetDemo` already calls `clearPayment`, so Reset demo bumps it too.

### README and AI log index

`README.md` has these `##` headings in order: "What and why", "APIs and how they help", "Run it locally", "Product decisions", "What I'd change with more time", and "AI tools" (placeholder). Sub-headings: "Try it" and "Deploy" under "Run it locally", "How I worked with Kiro" and "Specs, AI log, and tests" under "Product decisions", and "Known gaps" under "What I'd change with more time". The existing Demo mode, Check a message, and Deploy text moves under the right headings.

`docs/ai-log/README.md` has a short timeline with one line and one link per log file, and a note on how the log is made.

## Data Models

One change: `ownerName` on the account summary response. The database already has it. No migration.

## Error Handling

Nothing new fails. The header shows no initials if the summary cannot load. The Sent screen leaves out the rows it cannot fill. "Try again" on a check shows the usual `ApiErrorNote` if the check fails.

## Testing Strategy

Tests come first, run, and are committed alone, as before. Names start with the criterion ID, for example `PD-14.4:`.

| Layer | Approach | Covers |
|---|---|---|
| Colors and theme | Unit tests on `colors.ts` and `theme.ts`: palette values, contrast of every pair, Badge styles (no nowrap, ellipsis, fixed height, uppercase) | PD-1, PD-14.1, PD-14.3 |
| Labels | Collect every Chip label (verdict tables, status labels, sample chips) and test sentence case, then render each and compare the full text | PD-14.2, PD-14.4, PD-14.5 |
| Pure helpers | Example tests plus three fast-check properties | PD-2.2, PD-3.4, PD-6.2 |
| Screens | `renderScreen` with `@/lib/api` mocked and real seed values, one test group per mockup | PD-2 to PD-13 |
| Titles and favicon | Import each layout's `metadata`, read `icon.svg` | PD-2.6, PD-2.7 |
| Form reset | Fill the form, call `finishPayment`, `clearPayment`, and the reset hook, remount with the new key, and expect empty fields | PD-5.4, PD-5.5 |
| Source scans | No Chip color outside the theme, only Tabler icons, only one filled red button | PD-1.3, PD-1.6, PD-1.7 |
| Docs | Read `README.md` and `docs/ai-log`: headings in order, links exist, every scenario name exists in the seed and the sample labels, every log file is linked | PD-16, PD-17 |
| Manual | Headless Chrome screenshots at 375 px of every screen, viewed next to its mockup | PD-15.3 |

Existing tests that change on purpose: the sample button labels, "No recent payments yet.", the confirm-release route and page, the verdict table `icon` key and the info-icon clause in CM-11.11, the Cancelled text, and the exact-key test for the account summary. Each is updated in the test step of the task that changes it.

## Correctness Properties

Each property is tested with fast-check, at least 100 iterations, and tagged `Feature: polish-and-docs, Property N`. The rest of the criteria use the example and edge-case tests above.

### Property 1: Owner initials come from the first and last word

*For any* name made of one or more words of letters, in any letter case and with any spacing, `ownerInitials` returns one or two uppercase letters: the first letter of the first word and, when there is more than one word, the first letter of the last word.

**Validates: Requirements 2.2**

### Property 2: Payee tiles use at most two uppercase letters from the name

*For any* non-empty payee name, `payeeTileInitials` returns at most two uppercase letters, and each comes from the name: the first letters of the first two words for a name of two or more words, or the first two letters for a one-word name.

**Validates: Requirements 3.4**

### Property 3: Progress counts the answered questions

*For any* set of answers over a list of question ids, `answeredProgress` returns an answered count equal to the number of ids with a yes or no answer, a total equal to the number of ids, and a percent equal to answered over total (0 when there are no ids), always between 0 and 100.

**Validates: Requirements 6.2**
