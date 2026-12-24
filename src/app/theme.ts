import {
  Badge,
  createTheme,
  CSSVariablesResolver,
  DEFAULT_THEME,
  MantineColorsTuple,
  rem,
} from "@mantine/core";
import {
  BADGE_COLORS,
  ERROR_RED,
  ON_AMBER_COLOR,
  PLACEHOLDER_TEXT_COLOR,
  SECONDARY_TEXT_COLOR,
} from "../lib/colors";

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

// Mantine's default dimmed grey (#868e96) is only 3.3:1 on white, so use a darker one.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    "--mantine-color-dimmed": SECONDARY_TEXT_COLOR,
    "--mantine-color-placeholder": PLACEHOLDER_TEXT_COLOR,
  },
  dark: {},
});

// Mantine's red shade 6 (#fa5252) is only 3.3:1 on white. It styles error text and
// red outline buttons, so darken that one shade.
const [red0, red1, red2, red3, red4, red5, , red7, red8, red9] = DEFAULT_THEME.colors.red;
const red: MantineColorsTuple = [red0, red1, red2, red3, red4, red5, ERROR_RED, red7, red8, red9];

export const theme = createTheme({
  primaryColor: "harbor-navy",
  colors: {
    "harbor-navy": harborNavy,
    "harbor-amber": harborAmber,
    red,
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
    // Badge colors are chosen by variant name (sent, noRecord, neutral, danger), so screens
    // never write colors themselves. Each pair is dark text on a light or amber background.
    Badge: Badge.extend({
      styles: {
        root: { fontSize: "var(--mantine-font-size-md)" },
      },
      vars: (_theme, props) => {
        const colors = BADGE_COLORS[props.variant as keyof typeof BADGE_COLORS];
        if (!colors) return { root: {} };
        return {
          root: {
            "--badge-bg": colors.backgroundColor,
            "--badge-color": colors.color,
            "--badge-bd": "none",
          },
        };
      },
    }),
    // The back links are the only way out of a screen, so give them a 44px tap target.
    Anchor: {
      defaultProps: {
        mih: rem(44),
        display: "inline-flex",
        style: { alignItems: "center" },
      },
    },
    // Mantine sets alert titles and text to 16px; body text must be 18px or larger (UP-01).
    // Every alert in the app is an amber warning or hold, so set it up once here (ui.md).
    // Amber is the background; the text and icon on top are dark.
    Alert: {
      defaultProps: { color: "harbor-amber", variant: "light" },
      styles: {
        title: { fontSize: "var(--mantine-font-size-md)", color: ON_AMBER_COLOR },
        message: { fontSize: "var(--mantine-font-size-md)", color: ON_AMBER_COLOR },
        // Mantine colors the icon amber, which is only about 1.9:1 on the pale alert tint.
        // Amber is a background, never a text or icon color (ui.md).
        icon: { color: ON_AMBER_COLOR },
      },
    },
    // The Yes/No answers are the main thing a customer taps on the questions screen.
    // Mantine's default is about 30px tall with 16px text, so make each option 44px and 18px.
    SegmentedControl: {
      styles: {
        label: {
          minHeight: rem(44),
          fontSize: "var(--mantine-font-size-md)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      },
    },
  },
});
