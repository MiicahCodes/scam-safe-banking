# UI prototype — design

## Overview

This document describes the visual and structural design of the prototype. Screen content and component choices are defined here; the requirements document defines the behaviour and acceptance criteria.

The prototype covers eight screens: Dashboard, Send money, Scam questions, Payment held, Confirm release, Payment sent, Payment cancelled, and Check a message. All decision logic uses fakes from `src/lib/fakeDecisions.ts` — no server calls, no database.

## Architecture

The prototype is a client-side Next.js App Router application. All state lives in a React context (`prototypeState.tsx`). The fake decision functions (`fakeDecisions.ts`) are pure TypeScript functions that mirror the eventual `src/server/` modules they will be replaced by.

```
Browser
  └── Next.js App Router (client components)
        ├── prototypeState.tsx   (React context — shared payment/check state)
        ├── prototypeData.ts     (fake payees, message log, recent payments)
        └── fakeDecisions.ts     (fake pauseRule + messageCheck, no I/O)
```

No API routes, no database, no env vars required.

## Components and Interfaces

Each screen is a Next.js page component that reads from and writes to the prototype React context. The key shared interfaces are:

```ts
interface CurrentPayment {
  payee: string;       // display name
  amount: number;      // cents
  memo: string;
  isNewPayee: boolean;
}

type PaymentStatus = "none" | "held" | "sent" | "cancelled";
type HoldReason = "questions" | "suspicious-message" | null;
type MessageCheckResult = "sent" | "no-record" | "no-code" | "suspicious-url" | null;

interface PrototypeState {
  currentPayment: CurrentPayment | null;
  paymentStatus: PaymentStatus;
  holdReason: HoldReason;
  messageCheckResult: MessageCheckResult;
}
```

`fakeDecisions.ts` exports two functions:

```ts
function fakePauseRule(payment: CurrentPayment): "pause" | "pass";
function fakeMessageCheck(code: string, body: string): MessageCheckResult;
```

## Data Models

The prototype data lives entirely in memory (`prototypeData.ts`). No Prisma schema or database is involved.

```ts
interface KnownPayee { id: string; name: string; }
interface RecentPayment { payee: string; date: string; amountCents: number; }
interface SentMessage { code: string; subject: string; date: string; }

const AVAILABLE_BALANCE_CENTS = 1_245_000;  // $12,450.00
const KNOWN_PAYEES: KnownPayee[] = [...];
const RECENT_PAYMENTS: RecentPayment[] = [...];  // three entries, all in 2026
const SENT_MESSAGES: SentMessage[] = [
  { code: "HBL-2026-0892", subject: "Your statement is ready", date: "1 November 2026" },
];
const BAD_URL = "http://harborlight-secure.phishingsite.example/verify";
```

## Error Handling

All errors in the prototype are inline validation messages — no toasts or modals. Each field on the Send money form shows its error directly below the field. The Scam questions "Please answer each question" message appears near the Continue button.

Guards on `/questions`, `/held`, and `/confirm-release` redirect to `/send` using `useEffect` + `router.push` on mount when `currentPayment` is null.

## Testing Strategy

Unit tests cover `fakeDecisions.ts` (all pause rule and message check branches) and send form validation logic. Navigation smoke tests render each screen with appropriate state and assert the correct next route is triggered.

No integration tests — the prototype has no I/O layer to integrate against.

## Design system

### Harborlight Bank Mantine theme

```ts
// src/app/theme.ts
createTheme({
  primaryColor: "harbor-navy",   // custom colour: #1B3A5C
  colors: {
    "harbor-navy": [...shades],  // 10-shade ramp, base #1B3A5C
    "harbor-amber": [...shades], // 10-shade ramp, base #E8A838 — used for warnings
  },
  fontSizes: {
    xs: "14px",
    sm: "16px",
    md: "18px",   // base body size
    lg: "20px",
    xl: "24px",
  },
  headings: {
    sizes: {
      h1: { fontSize: "32px" },
      h2: { fontSize: "26px" },
      h3: { fontSize: "22px" },
    },
  },
  components: {
    Button: {
      defaultProps: { size: "lg" },   // lg = 44px+ height
    },
    TextInput: {
      defaultProps: { size: "md" },
    },
    Select: {
      defaultProps: { size: "md" },
    },
  },
})
```

**Navy** (`#1B3A5C`) — primary actions, nav, headings. Conveys calm and trust.  
**Soft amber** (`#E8A838`) — warnings and holds. Used as a **background or border colour only** — amber fails WCAG AA contrast when used as text colour on white. Always put dark (navy or black) text on top of an amber background. Never use amber as a text or icon colour. Always pair with an icon and text label, never colour alone.  
**White / light grey** — page backgrounds and card surfaces.

---

## Application shell

**Component:** `AppShell` (Mantine)  
**Layout:** fixed top header + full-width content area.  

**Header contents:**
- Left: Harborlight Bank wordmark (text, navy)
- Right: Margaret Chen's name (Text, sm, grey)

No sidebar. Navigation is contextual — each screen has its own back/home link.

---

## Screen 1 — Dashboard

**Route:** `/` (home page)

**Layout:** `Container` (max-width 900px, centred) > `Stack` (gap lg)

**Sections:**

```
┌─────────────────────────────────────────┐
│ Header (AppShell)                        │
├─────────────────────────────────────────┤
│ Stack                                    │
│  ┌───────────────────────────────────┐  │
│  │ Paper (card)                      │  │
│  │  Title h2: "Good morning, Margaret"│  │
│  │  Text: "Harborlight Bank — demo"  │  │
│  │  Title h1: "$12,450.00"           │  │
│  │  Text sm: "Available balance"     │  │
│  └───────────────────────────────────┘  │
│                                          │
│  Button (primary, full-width):           │
│  "Send money"  →  /send                 │
│                                          │
│  ┌───────────────────────────────────┐  │
│  │ Paper (card)                      │  │
│  │  Title h3: "Recent payments"      │  │
│  │  Table or Stack of payment rows:  │  │
│  │  · 12 Dec — Water bill  $89.00    │  │
│  │  · 10 Dec — Dr Patel   $150.00    │  │
│  │  · 8 Dec  — Corner Deli $23.50   │  │
│  └───────────────────────────────────┘  │
│                                          │
│  ┌───────────────────────────────────┐  │
│  │ Paper (card, same as balance)     │  │
│  │  Title h3: "Check a message"      │  │
│  │  Text: "Got a message that says   │  │
│  │  it's from us? Check it here."    │  │
│  │  Button (outline): "Check a       │  │
│  │  message"  →  /check              │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

The Check a message entry point is a card, not a text link, so it is easy to find. The button has no arrow: a left arrow reads as "back".

**Key components:** `AppShell`, `Container`, `Stack`, `Paper`, `Title`, `Text`, `Button`, `Table`  
**Accessibility:** "Send money" button is the primary action — large, full-width, 44px+. Balance figure uses `Title` (h1) so it reads as the most prominent number on the page.

---

## Screen 2 — Send money

**Route:** `/send`

**Layout:** `Container` (max-width 600px) > `Stack`

```
┌─────────────────────────────────────────┐
│ Anchor ← Back to account                │
│ Title h2: "Send money"                  │
│                                          │
│ Paper                                   │
│  Select: "Who are you paying?"          │
│    Options: Water board, Dr Patel,      │
│    Corner Deli, + "Someone new"         │
│                                          │
│  TextInput: "Their name" (shown when    │
│    "Someone new" selected)              │
│                                          │
│  NumberInput: "Amount" ($)              │
│                                          │
│  TextInput: "What's this payment for?"  │
│    (memo)                               │
│                                          │
│  Button (primary): "Continue"           │
└─────────────────────────────────────────┘
```

**Validation on submit:**
- Payee blank → "Please choose who you're paying."
- Amount not a number → "Please enter a valid amount."
- Amount ≤ 0 → "Please enter an amount greater than zero."
- Amount > available balance → "You don't have enough in your account for this payment."

**Pause rule applied on submit (via `fakeDecisions.ts`):**
- New payee AND amount ≥ $500 → navigate to `/questions`
- Memo contains keyword → navigate to `/questions`
- Otherwise → navigate to `/sent`

**Key components:** `Container`, `Stack`, `Paper`, `Select`, `TextInput`, `NumberInput`, `Button`, `Anchor`  
**Fake data:** known payees seeded in `prototypeData.ts`; "Someone new" always counts as a new payee.

---

## Screen 3 — Scam questions

**Route:** `/questions`

**Guard:** If no active payment in prototype state, redirect to `/send`.

**Layout:** `Container` (max-width 640px) > `Stack`

```
┌─────────────────────────────────────────┐
│ Title h2: "Before you send"             │
│ Text: "We just want to check a few      │
│ things. It only takes a moment."        │
│                                          │
│ Paper                                   │
│  Stack (gap md)                         │
│                                          │
│  Q1: "Did someone contact you first     │
│  asking you to make this payment?"      │
│  SegmentedControl / RadioGroup: Yes/No  │
│                                          │
│  [If Q1 = Yes — revealed inline:]       │
│  ┌─────────────────────────────────┐   │
│  │ Paper (amber border, icon)      │   │
│  │ Text: "Would you like to check  │   │
│  │ if that message came from us?"  │   │
│  │ TextInput: "Reference code"     │   │
│  │ Textarea: "Paste the message    │   │
│  │ here"                           │   │
│  │ Button (outline): "Check this   │   │
│  │ message"  (no navigation)       │   │
│  │ [Result shown here, inline]     │   │
│  └─────────────────────────────────┘   │
│                                          │
│  Q2: "Is someone pressuring you to pay  │
│  quickly?"   Yes/No                     │
│                                          │
│  Q3: "Did someone ask you to keep this  │
│  payment secret?"   Yes/No              │
│                                          │
│  Q4: "Were you asked to buy gift cards  │
│  or crypto?"   Yes/No                   │
│                                          │
│  [If Continue clicked with unanswered   │
│  questions:]                            │
│  Text (error): "Please answer each      │
│  question"                              │
│                                          │
│  Button (primary, always enabled):      │
│  "Continue"                             │
└─────────────────────────────────────────┘
```

**Why the payment was paused:** under the intro text, a short list shows each reason returned by the fake pause rule (for example "You're paying someone new, and the amount is $500 or more."). The reasons are plain language, with no alarm wording.

**Inline check:** the same `MessageChecker` component used on `/check` renders under Q1. The user never leaves the payment. The answers and the check result live in shared prototype state, so nothing is lost.

**On submit:**
- Any unanswered question → show "Please answer each question", do not navigate.
- Any yes → navigate to `/held`
- All no → navigate to `/sent`
- If message was checked and was suspicious → navigate to `/held` (overrides all no answers)

**Key components:** `Container`, `Stack`, `Paper`, `Title`, `Text`, `SegmentedControl` or `Radio.Group`, `Button`  
**Amber inline panel** uses `harbor-amber` tint background — accompanied by an icon and text label, never colour alone.  
**The Continue button is always enabled.** A disabled button gives no feedback about why it cannot be clicked; the inline error message does that job instead.

---

## Screen 4 — Payment held

**Route:** `/held`

**Guard:** If no active payment in prototype state, redirect to `/send`.

**Layout:** `Container` (max-width 640px) > `Stack`

```
┌─────────────────────────────────────────┐
│ Alert (amber, warning icon)             │
│  Title: "We've paused your payment"     │
│  Text: "Your payment to [payee] for     │
│  $[amount] has been paused."            │
│                                          │
│ Paper                                   │
│  Text: "This can happen when a payment  │
│  has features that sometimes appear in  │
│  scams. You can still send it — it's    │
│  your money."                           │
│                                          │
│  [If held due to suspicious message:]   │
│  Text (amber): what the check found:    │
│  no record, no reference code, or a     │
│  flagged link (one line for each)       │
│                                          │
│ Stack (gap sm)                          │
│  Button (primary):   "Release anyway"   │
│  Button (outline):   "Cancel payment"   │
│  Button (subtle):    "Call us"          │
│                                          │
│ [Call us section — shown as text below  │
│  the button or in a subtle panel:]      │
│  Text: "1-800-555-0199"                 │
│  Text sm (grey): "Or use the number on  │
│  the back of your card."                │
└─────────────────────────────────────────┘
```

**Release anyway — if held due to suspicious message:** navigates to `/confirm-release`.  
**Release anyway — otherwise:** navigates directly to `/sent`.  
**Cancel:** navigates to `/cancelled`.

**Key components:** `Container`, `Stack`, `Alert`, `Paper`, `Text`, `Button`

---

## Screen 5 — Confirm release (suspicious message path only)

**Route:** `/confirm-release`

**Guard:** If no active payment in prototype state, redirect to `/send`.

**Layout:** `Container` (max-width 560px) > `Stack`

```
┌─────────────────────────────────────────┐
│ Alert (amber, warning icon)             │
│  Title: "We have no record of that      │
│  message"                               │
│  Text: "The message you checked does    │
│  not match anything we sent you. If     │
│  someone is asking you to make this     │
│  payment, it may be a scam."            │
│                                          │
│ Paper                                   │
│  Text: "You can still send the payment  │
│  — it's your decision. If you're not    │
│  sure, please call us first."           │
│                                          │
│ Stack                                   │
│  Button (primary): "Send the payment    │
│  anyway"  →  /sent                     │
│  Button (outline): "Cancel payment"     │
│    →  /cancelled                        │
│  Button (subtle):  "Call us first"      │
│                                          │
│ [Call us section:]                      │
│  Text: "1-800-555-0199"                 │
│  Text sm (grey): "Or use the number on  │
│  the back of your card."                │
└─────────────────────────────────────────┘
```

**Key components:** `Container`, `Stack`, `Alert`, `Paper`, `Text`, `Button`

---

## Screen 6 — Payment sent

**Route:** `/sent`

**Layout:** `Container` (max-width 560px) > `Stack` (centred)

```
┌─────────────────────────────────────────┐
│ ThemeIcon (large, navy, check icon)     │
│ Title h2: "Payment sent"                │
│ Text: "Your payment of $[amount] to     │
│ [payee] has been sent."                 │
│                                          │
│ Button (outline): "Back to account"     │
│   →  /                                  │
└─────────────────────────────────────────┘
```

**Key components:** `Container`, `Stack`, `ThemeIcon`, `Title`, `Text`, `Button`

---

## Screen 6a — Payment cancelled

**Route:** `/cancelled`

**Layout:** `Container` (max-width 560px) > `Stack` (centred)

```
┌─────────────────────────────────────────┐
│ ThemeIcon (large, grey, x icon)         │
│ Title h2: "Payment cancelled"           │
│ Text: "Payment cancelled — nothing was  │
│ sent."                                  │
│                                          │
│ Button (outline): "Back to account"     │
│   →  /                                  │
└─────────────────────────────────────────┘
```

**Key components:** `Container`, `Stack`, `ThemeIcon`, `Title`, `Text`, `Button`

---

## Screen 7 — Check a message

**Route:** `/check`

**Layout:** `Container` (max-width 700px) > `Stack`

```
┌─────────────────────────────────────────┐
│ Anchor ← Back to account                │
│ Title h2: "Check a message"             │
│ Text: "If you've received a message     │
│ claiming to be from Harborlight Bank,   │
│ you can check it here."                 │
│                                          │
│ Paper                                   │
│  TextInput: "Reference code"            │
│    Helper: "A code like HBL-2024-XXXX   │
│    — shown at the top of real messages" │
│                                          │
│  Textarea: "Paste the message here"     │
│                                          │
│  Button (primary): "Check this message" │
│                                          │
│ ── Results (shown after submit) ──      │
│                                          │
│ Paper                                   │
│  Title h3: "What we found"              │
│                                          │
│  [Code result — one of:]                │
│  · Badge (green) + Text:                │
│    "We sent this on [date]"             │
│  · Badge (amber) + Text:                │
│    "We have no record of this message"  │
│  · Badge (grey) + Text:                 │
│    "No reference code — real Harborlight│
│    messages always include one"         │
│                                          │
│  [URL findings if any:]                 │
│  · Flagged: Badge (red) + URL + Text    │
│  · Not flagged: Text (grey)             │
│                                          │
│  [Phone findings if any:]               │
│  · Reported: Badge (amber) + number     │
│  · Not reported: Text (grey)            │
│                                          │
│  [If result is suspicious:]             │
│  Alert (amber):                         │
│  "This message shows warning signs."   │
│  Text: "1-800-555-0199"                │
│  Text sm (grey): "Or use the number on │
│  the back of your card."               │
│  Button (primary): "Call us"           │
│  [If payment on hold:]                  │
│  Button (outline, red):                 │
│  "Cancel my held payment"              │
└─────────────────────────────────────────┘
```

**Suspicious in prototype:** determined from fake data lookup — if code not in log, code absent, or message contains the pre-seeded bad URL.  
**Reference code format:** `HBL-YYYY-NNNN` — four-digit year, four-digit sequence (e.g. `HBL-2026-0892`). The helper text on the input field shows this format as an example.  
**Key components:** `Container`, `Stack`, `Paper`, `TextInput`, `Textarea`, `Button`, `Badge`, `Alert`, `Anchor`, `Title`, `Text`

---

## State management

The prototype uses React state only — no server calls, no database.

```
prototypeState (held in a React context or top-level page state):
  currentPayment: { payee, amount, memo } | null
  paymentStatus: "none" | "held" | "sent" | "cancelled"
  holdReason: "questions" | "suspicious-message" | null
  answers: ("yes" | "no" | null)[]   // the four scam questions
  messageCheckResult: { codeVerdict, linkVerdict, date?, subject? } | null
```

`codeVerdict` is `"sent" | "no-record" | "no-code"`. `linkVerdict` is `"flagged" | "not-flagged"`. They are separate fields so a flagged link can never hide what the code lookup found. These types live in `src/types` and are imported everywhere.

Navigating between screens passes state via URL params or React context. No `localStorage` or cookies needed for the prototype.

Guards: `/questions`, `/held`, and `/confirm-release` check for an active payment on mount. If `currentPayment` is null, they redirect to `/send`.

---

## File layout

Pages only read state and arrange components. Behavior lives in hooks in `src/lib`, and repeated markup lives in `src/components`. See `.kiro/steering/structure.md` for what goes in each folder.

```
src/app/
  page.tsx                   # Dashboard
  send/page.tsx              # Send money
  questions/page.tsx         # Scam questions
  held/page.tsx              # Payment held
  confirm-release/page.tsx   # Confirm release
  sent/page.tsx              # Payment sent
  cancelled/page.tsx         # Payment cancelled
  check/page.tsx             # Check a message
  theme.ts                   # Harborlight Mantine theme and CSS variable overrides
  providers.tsx              # Client wrapper: MantineProvider and shared prototype state
  layout.tsx                 # AppShell with the header

src/components/
  CallUsCard.tsx             # The bank number and the back-of-card note (held, confirm-release, check)
  MessageChecker.tsx         # Reference code + message form and result (/check and /questions)
  ResultScreen.tsx           # End-of-flow screen (sent, cancelled)
  YesNoQuestion.tsx          # One scam question with Yes and No

src/lib/
  prototypeData.ts           # Fake payees, sent-message log, recent payments
  fakeDecisions.ts           # Temporary pause rule, message check, and hold decision (placeholder for src/server/)
  prototypeState.tsx         # React context for shared payment, answers, and check state
  useRequirePayment.ts       # Redirects to /send when no payment is in progress
  usePaymentActions.ts       # Release, send anyway, and cancel
  useScamQuestions.ts        # Answers, pause reasons, and Continue
  useSendMoneyForm.ts        # Send money form fields, errors, and submit
  validatePayment.ts         # Payee and amount validation
  pauseReasonText.ts         # Plain-language text for each pause reason
  format.ts                  # formatCents
  bank.ts                    # The bank phone number
  colors.ts                  # Text and badge colors that pass 4.5:1

src/types/
  payment.ts                 # CurrentPayment, PauseReason, PauseDecision, Answer, HoldDecision
  messageCheck.ts            # CodeVerdict, LinkVerdict, MessageCheckResult
```
