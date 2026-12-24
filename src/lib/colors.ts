// Text and badge colors chosen to pass WCAG AA (4.5:1). The contrast test checks each pair.
// Amber is a background only, with dark text on top (see ui.md).

/** Secondary (dimmed) grey text on white. 6.09:1. */
export const SECONDARY_TEXT_COLOR = "#5c636a";

/** Placeholder text on white. Mantine's default grey is only 2.1:1; this is 4.69:1 and still lighter than typed text. */
export const PLACEHOLDER_TEXT_COLOR = "#6c757d";

/** Mantine's red shade 6 darkened for error text and red outline buttons. 5.46:1 on white. */
export const ERROR_RED = "#c92a2a";

/** Text and icon color on an amber background. 8.24:1 on #E8A838, and strong on the pale amber alert tint. */
export const ON_AMBER_COLOR = "#0c1c30";

interface BadgeColors {
  color: string;
  backgroundColor: string;
}

/** Dark text on a light or amber background, so a badge never relies on white text. */
export const BADGE_COLORS = {
  sent: { color: "#14532d", backgroundColor: "#d3f9d8" },
  noRecord: { color: ON_AMBER_COLOR, backgroundColor: "#E8A838" },
  neutral: { color: "#343a40", backgroundColor: "#e9ecef" },
  danger: { color: "#8a1c1c", backgroundColor: "#ffe3e3" },
} satisfies Record<string, BadgeColors>;
