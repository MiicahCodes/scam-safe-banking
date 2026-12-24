import { createTheme, CSSVariablesResolver, MantineColorsTuple } from "@mantine/core";

// Ten-shade ramp for harbor-navy (#1B3A5C).
// Shade 6 is the base; shades 0–5 lighten toward white, 7–9 darken toward black.
const harborNavy: MantineColorsTuple = [
  "#e8edf3", // 0 — near white
  "#c5d0de",
  "#a2b4c9",
  "#7f97b4",
  "#5c7b9f",
  "#3a5e8a",
  "#1B3A5C", // 6 — base
  "#16304e",
  "#112640",
  "#0c1c30", // 9 — near black
];

// Ten-shade ramp for harbor-amber (#E8A838).
// Amber is used as a background/border color only — not as text on white (#E8A838 fails WCAG AA).
// Always use dark text (navy or black) on top of an amber surface.
const harborAmber: MantineColorsTuple = [
  "#fdf4e3", // 0
  "#fae5b8",
  "#f7d58d",
  "#f4c462",
  "#f1b447",
  "#eea82e",
  "#E8A838", // 6 — base
  "#c48a2a",
  "#a06c1d",
  "#7c4e10", // 9
];

// Colors for text that Mantine styles through CSS variables ("dimmed" grey text).
// STUB for the failing-test commit: these are Mantine's defaults, which fail 4.5:1 on white.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { "--mantine-color-dimmed": "#868e96" },
  dark: {},
});

export const theme = createTheme({
  primaryColor: "harbor-navy",
  colors: {
    "harbor-navy": harborNavy,
    "harbor-amber": harborAmber,
  },
  fontFamily: "var(--font-geist-sans), sans-serif",
  fontSizes: {
    xs: "14px",
    sm: "16px",
    md: "18px", // base body size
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
      defaultProps: { size: "lg" }, // 44px+ height
    },
    TextInput: {
      defaultProps: { size: "md" },
    },
    NumberInput: {
      defaultProps: { size: "md" },
    },
    Select: {
      defaultProps: { size: "md" },
    },
    Textarea: {
      defaultProps: { size: "md" },
    },
    // Mantine's default helper and error text is about 14px, and badges are 13px.
    // Body text must be 18px or larger (UP-01), so set them to the base size here.
    InputWrapper: {
      styles: {
        description: { fontSize: "var(--mantine-font-size-md)" },
        error: { fontSize: "var(--mantine-font-size-md)" },
      },
    },
    Badge: {
      styles: {
        root: { fontSize: "var(--mantine-font-size-md)" },
      },
    },
  },
});
