# UI conventions

## Design system

Harborlight Bank uses a custom Mantine theme defined in `src/app/theme.ts`. All UI is built with Mantine components. Do not add a second component library.

**Colours:**
- `harbor-navy` (`#042C53`) — primary colour: buttons, nav, headings.
- `harbor-teal` (`#1D9E75`) — accent: safe or protective actions and notes.
- Page background `#F4F6F9`; cards are white.
- Amber is the `held` Tone (background `#FAEEDA`, text `#633806`, border `#EF9F27`) — warnings and holds only. Never use amber as decoration. **Amber is used only as a background or border colour, never as text colour on a white or light background** — it fails WCAG AA contrast at that size. Always pair an amber background with dark (navy or black) text on top.

**Typography:**
- Base body size: 18px (`md` in the theme).
- Minimum body size anywhere: 16px.
- Scale: xs=14, sm=16, md=18, lg=20, xl=24. Headings: h3=22, h2=26, h1=32.

**Touch targets:** all interactive elements minimum 44px tall. Use `size="lg"` on Button and input components by default.

**Colour-only signals:** never communicate state with colour alone. Always pair with an icon or text label.

---

## Component usage

### Layout

| Need | Component |
|---|---|
| Page shell with header | `AppShell` |
| Centred content column | `Container` (maxWidth as needed per screen) |
| Vertical stack of elements | `Stack` |
| Horizontal row | `Group` |
| Card / content surface | `Paper` (with `p="lg"` padding) |

### Typography

| Need | Component |
|---|---|
| Page or section heading | `Title` (order="2" or "3") |
| Body text | `Text` |
| Small label or helper | `Text size="sm" c="dimmed"` |

### Forms

| Need | Component |
|---|---|
| Text field | `TextInput` |
| Multi-line text | `Textarea` |
| Number field | `NumberInput` |
| Dropdown / select | `Select` |
| Yes/No toggle | `SegmentedControl` with two options, or `Radio.Group` |

All inputs use `size="md"` (18px) by default.

### Buttons

| Need | Component / variant |
|---|---|
| Primary action | `Button` variant="filled" (navy) |
| Secondary action | `Button` variant="outline" |
| Low-emphasis action | `Button` variant="subtle" |
| Destructive / cancel | `Button` variant="outline" color="red" |

All buttons use `size="lg"` by default (44px+ height). One primary button per screen.

### Alerts and status

| Need | Component |
|---|---|
| Warning / hold state | `Banner` (`src/components/Banner.tsx`) with tone `held` for holds and tone `danger` for scam warnings, and an icon |
| Success confirmation | `ThemeIcon` + `Text` (no Banner needed) |
| Inline result badge | `Badge` with appropriate colour + text label |

`Banner` is for situations that need action or attention. Do not use it for neutral information.

### Navigation

| Need | Component |
|---|---|
| Back / home link | `Anchor` with a left-arrow prefix |
| In-page section link | `Anchor` |

---

## Accessibility checklist (per screen)

- [ ] All text ≥ 16px; body text ≥ 18px.
- [ ] Primary action button is the most visually prominent element.
- [ ] Every form input has a visible label (not just a placeholder).
- [ ] Every coloured state indicator has a text or icon companion.
- [ ] Focus order follows the visual reading order.
- [ ] No content relies solely on colour, position, or shape.
