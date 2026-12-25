import {
  Badge,
  createTheme,
  CSSVariablesResolver,
  DEFAULT_THEME,
  MantineColorsTuple,
  rem,
} from "@mantine/core";
import {
  ERROR_RED,
  HELD_BORDER,
  ON_AMBER_COLOR,
  PAGE_BACKGROUND,
  PLACEHOLDER_TEXT_COLOR,
  SECONDARY_TEXT_COLOR,
  TONES,
} from "../lib/colors";
import classes from "./harbor.module.css";

// Ten-shade ramp for harbor-navy. Shade 6 (#042C53) is the base;
// shades 0-5 lighten toward white, 7-9 darken toward black.
const harborNavy: MantineColorsTuple = [
  "#e7eef6",
  "#c4d3e4",
  "#9fb6d0",
  "#7a99bc",
  "#547ba5",
  "#2f5d8e",
  "#042C53", // 6 - base
  "#032547",
  "#021d38",
  "#011529",
];

// Ten-shade ramp for harbor-teal. Shade 6 (#1D9E75) is the base.
// There is no amber ramp: amber now appears only as the held Tone.
const harborTeal: MantineColorsTuple = [
  "#e1f5ee",
  "#bfe9da",
  "#9bdcc5",
  "#76ceb0",
  "#52bf9b",
  "#34b088",
  "#1D9E75", // 6 - base
  "#17805e",
  "#116147",
  "#0b4231",
];

// Mantine's default dimmed grey (#868e96) is only 3.3:1 on white, so use a darker one.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    "--mantine-color-dimmed": SECONDARY_TEXT_COLOR,
    "--mantine-color-placeholder": PLACEHOLDER_TEXT_COLOR,
    // Mantine paints the page with this variable. Cards and dialogs set white themselves below.
    "--mantine-color-body": PAGE_BACKGROUND,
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
    "harbor-teal": harborTeal,
    red,
  },
  defaultRadius: "12px",
  radius: { lg: "16px" },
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
      defaultProps: { size: "md", hideControls: true },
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
    // Badge variants are the Tone names (sent, held, danger, info, teal, neutral), so screens
    // never write colors themselves. Each pair is dark text on a light background.
    // A chip grows with its text: no fixed height, no ellipsis, no forced single line.
    Badge: Badge.extend({
      styles: {
        root: {
          fontSize: "var(--mantine-font-size-md)",
          height: "auto",
          minHeight: "28px",
          whiteSpace: "normal",
          overflow: "visible",
          textOverflow: "clip",
          textTransform: "none",
          lineHeight: 1.3,
          paddingBlock: "4px",
        },
        label: {
          whiteSpace: "normal",
          overflow: "visible",
          textOverflow: "clip",
          textTransform: "none",
          lineHeight: 1.3,
        },
      },
      vars: (_theme, props) => {
        const colors = TONES[props.variant as keyof typeof TONES];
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
    // Every alert in the app is a warning or hold, so set it up once here (ui.md).
    // The held Tone is the background; the text and icon on top are dark.
    Alert: {
      styles: {
        root: {
          backgroundColor: TONES.held.backgroundColor,
          border: `1px solid ${HELD_BORDER}`,
        },
        title: { fontSize: "var(--mantine-font-size-md)", color: ON_AMBER_COLOR },
        message: { fontSize: "var(--mantine-font-size-md)", color: ON_AMBER_COLOR },
        icon: { color: ON_AMBER_COLOR },
      },
    },
    // Page background is gray, so surfaces that sit on it are white.
    Paper: { styles: { root: { backgroundColor: "#fff" } } },
    Modal: { styles: { content: { backgroundColor: "#fff" } } },
    // The Yes/No answers are the main thing a customer taps on the questions screen.
    // Each option is 44px tall with 18px text. The chosen one gets a navy border, an info fill and
    // bold text (harbor.module.css), so the choice never relies on color alone.
    SegmentedControl: {
      defaultProps: { fullWidth: true, radius: "md" },
      classNames: { root: classes.segmentedRoot, label: classes.segmentedLabel },
      styles: {
        label: {
          minHeight: rem(44),
          fontSize: "var(--mantine-font-size-md)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
        indicator: { display: "none" },
      },
    },
  },
});
