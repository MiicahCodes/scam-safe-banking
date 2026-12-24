---
inclusion: manual
---

# Code review checklist

Load this with `#code-review`. It is a checklist for reviewing code against our other steering files.

## Rules for the review

- **Report findings only.** Do not change code, tests, or specs while reviewing.
- **Every finding becomes a task** in the spec's `tasks.md`, under a new "Review findings" section, before anyone fixes it (see `conventions.md`). Each task has a test step and a code step (see `testing.md`). Adding the tasks is the only edit a review makes, and only when asked.
- **Do not start the tasks** until the user says so.
- Read the code before judging it. Search for the patterns below, then open the files. Do not report something you have not seen.
- Questions that need a product decision go in a separate "open questions" list. They are not tasks until the user decides.

## How to write a finding

One short entry per finding:

- **Where:** file and line.
- **What is wrong:** one or two sentences, in plain words.
- **Checklist item:** which one below.
- **What the user would see:** the effect on a customer or a reviewer.
- **Task:** a test step that shows the problem, and a code step that fixes it, each linked to a requirement ID.

## Checklist

### 1. Buttons and links that do nothing
- Every button has an `onClick`, a `type="submit"` inside a form, or is a link with an `href`.
- A button that should navigate goes to a real route. Phone numbers are `tel:` links.
- An action that changes state also shows a result. If the state is set and then reset, nothing visible happens.
- A back or home link goes where it says. *(ui.md: Navigation)*

### 2. User-facing text that can be wrong for some cases
- The text matches every case that can reach it, not only the common one. Check each branch: no code, a code with no record, a real code with a flagged link.
- No wording that is false at some times of day, for some amounts, or for some results (for example a fixed "Good morning").
- Never say a message is "safe". Say what was found. Calm and direct, no alarm words. *(product.md: Tone and copy)*
- Plain language, US spelling and dates, and "you" for the customer.
- Empty states, error states, and "service down" states have text.

### 3. State that can go stale or be hidden
- Shared state is reset when a new flow starts and when a flow ends.
- A finished or cancelled payment is not still "in progress", so guarded screens close.
- A result shown on screen matches the inputs next to it, and the answers it depends on.
- State that changes the outcome is visible to the customer. Nothing hidden decides whether a payment is held. *(product.md: Safe send)*
- Values copied from state into local state do not drift apart.

### 4. Logic that depends on list order or magic numbers
- No `[0]`, `i === 0`, or "the third question". Use an id or a name.
- Thresholds, limits, sizes, and keywords are named constants in one place, and text that mentions them is built from the constant. *(code-quality.md: Constants)*
- Money is integer cents. *(tech.md: Conventions)*

### 5. Inline styles or default Mantine colors instead of theme values
- No `style={{ ... }}` or `styles={{ ... }}` with colors in pages or components. Put it in `theme.ts` or `colors.ts`.
- No default Mantine color names (`red`, `gray`, `green`, `dark-9`) where a theme color exists.
- Amber is a background or border only, with dark text on top. *(ui.md: Colours)*
- The same style written in more than one place is a theme setting.

### 6. Text under 18px or touch targets under 44px
- No `size="sm"` or `size="xs"` on `Text`, `Button`, `Badge`, or inputs. Helper and error text are 18px too. *(ui.md: Typography)*
- Every button, link, and answer option is at least 44px tall.
- Check Mantine components that set their own size: `SegmentedControl`, `Alert`, `Badge`, `Anchor`.
- Nothing relies on color alone. Every colored state has an icon or text. *(ui.md: Colour-only signals)*

### 7. Duplicated code
- The same markup in two screens becomes a component in `src/components`.
- The same logic in two places moves to `src/lib` or `src/server`. *(code-quality.md: Shared logic)*
- Test helpers copied between test files move to `src/test`.

### 8. Business logic in pages
- A page reads state and arranges components. No handlers, no form state, no rules. *(architecture.md, structure.md)*
- A component takes props and renders. It does not decide where the user goes next.
- Rules like the pause rule are pure functions with no side effects. *(architecture.md)*

### 9. Missing tests for a behavior
- Every acceptance criterion has a test whose name starts with its requirement ID. *(testing.md)*
- Unhappy paths: bad input, empty states, and a dependency being down.
- Tests exercise the real function or screen. A test that re-implements the logic it checks is a finding.
- Anything that queries or changes data has a real-database test.
- A new component has a render test.

### 10. Secrets or real personal data
- No keys, tokens, passwords, or connection strings in code, tests, or docs. Environment variables are read only through `src/server/env.ts`. *(code-quality.md)*
- All names, accounts, and numbers are fictional. Phone numbers use the 555-01xx range. *(product.md)*
- `.env` is not committed. *(tech.md)*

## Report format

End the review with:

1. **Findings:** numbered, grouped by checklist item.
2. **Not found:** checklist items with no findings, in one line each, so it is clear they were checked.
3. **Open questions:** product decisions the user has to make.
4. **Proposed tasks:** the task list, ready to paste into `tasks.md`.
