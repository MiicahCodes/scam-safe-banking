# UI prototype — design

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
**Soft amber** (`#E8A838`) — warnings and holds. Warm rather than alarming; used with an icon and text label, never colour alone.  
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
│  Anchor: "Check a message"  →  /check   │
└─────────────────────────────────────────┘
```

**Key components:** `AppShell`, `Container`, `Stack`, `Paper`, `Title`, `Text`, `Button`, `Anchor`, `Table`  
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

**Pause rule applied on submit (client-side):**
- New payee AND amount ≥ $500 → navigate to `/questions`
- Memo contains keyword → navigate to `/questions`
- Otherwise → navigate to `/sent`

**Key components:** `Container`, `Stack`, `Paper`, `Select`, `TextInput`, `NumberInput`, `Button`, `Anchor`  
**Fake data:** known payees seeded in memory; "Someone new" always counts as a new payee.

---

## Screen 3 — Scam questions

**Route:** `/questions`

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
│  │ Paper (amber tint, border)      │   │
│  │ Text: "Would you like to check  │   │
│  │ if that message came from us?"  │   │
│  │ Button (outline): "Check the    │   │
│  │ message →"  →  /check?from=pay  │   │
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
│  Button (primary, shown after all       │
│  answered): "Continue"                  │
└─────────────────────────────────────────┘
```

**On submit:**
- Any yes → navigate to `/held`
- All no → navigate to `/sent`
- If message was checked and was suspicious → navigate to `/held` (overrides all no answers)

**Key components:** `Container`, `Stack`, `Paper`, `Title`, `Text`, `SegmentedControl` or `Radio.Group`, `Button`  
**Amber inline panel** uses `harbor-amber` tint background — accompanied by an icon and text label, never colour alone.

---

## Screen 4 — Payment held

**Route:** `/held`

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
│  Text (amber): "You checked a message   │
│  and we have no record of sending it."  │
│                                          │
│ Stack (gap sm)                          │
│  Button (primary):   "Release anyway"   │
│  Button (outline):   "Cancel payment"   │
│  Button (subtle):    "Call us: 0800 …"  │
└─────────────────────────────────────────┘
```

**Release anyway — if held due to suspicious message:** navigates to `/confirm-release` first.  
**Release anyway — otherwise:** navigates directly to `/sent`.  
**Cancel:** navigates to `/` (Dashboard).

**Key components:** `Container`, `Stack`, `Alert`, `Paper`, `Text`, `Button`

---

## Screen 5 — Confirm release (suspicious message path only)

**Route:** `/confirm-release`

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
│    →  /                                 │
│  Button (subtle):  "Call us first"      │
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
│  Button (primary): "Call us: 0800 …"   │
│  [If payment on hold:]                  │
│  Button (outline, red):                 │
│  "Cancel my held payment"              │
└─────────────────────────────────────────┘
```

**Suspicious in prototype:** determined from fake data lookup — if code not in log, code absent, or message contains the pre-seeded bad URL.  
**Key components:** `Container`, `Stack`, `Paper`, `TextInput`, `Textarea`, `Button`, `Badge`, `Alert`, `Anchor`, `Title`, `Text`

---

## State management

The prototype uses React state only — no server calls, no database.

```
prototypState (held in a React context or top-level page state):
  currentPayment: { payee, amount, memo } | null
  paymentStatus: "none" | "held" | "sent" | "cancelled"
  holdReason: "questions" | "suspicious-message" | null
  messageCheckResult: "sent" | "no-record" | "no-code" | "suspicious-url" | null
```

Navigating between screens passes state via URL params or React context. No `localStorage` or cookies needed for the prototype.

---

## File layout

```
src/app/
  page.tsx                   # Dashboard
  send/page.tsx              # Send money
  questions/page.tsx         # Scam questions
  held/page.tsx              # Payment held
  confirm-release/page.tsx   # Confirm release (suspicious path)
  sent/page.tsx              # Payment sent
  check/page.tsx             # Check a message
  theme.ts                   # Harborlight Mantine theme
  layout.tsx                 # AppShell wrapper (already exists)

src/lib/
  prototypeData.ts           # Fake payees, sent-message log, recent payments
  pauseRule.ts               # Pure function — pause rule logic (no DB)
  messageCheck.ts            # Pure function — fake message check logic (no API)
```
