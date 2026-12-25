// Text and badge colors chosen to pass WCAG AA (4.5:1). The contrast test checks each pair.
// Amber is a background only, with dark text on top (see ui.md).

/** Secondary (dimmed) grey text on white. 6.09:1. */
export const SECONDARY_TEXT_COLOR = "#5c636a";

/** Placeholder text on white. Mantine's default grey is only 2.1:1; this is 4.69:1 and still lighter than typed text. */
export const PLACEHOLDER_TEXT_COLOR = "#6c757d";

/** Mantine's red shade 6 darkened for error text and red outline buttons. 5.46:1 on white. */
export const ERROR_RED = "#c92a2a";

/** Text and icon color on the held (amber) Tone. Dark navy, so amber is never a text color. */
export const ON_AMBER_COLOR = "#0c1c30";

export const BRAND_NAVY = "#042C53";
export const BRAND_TEAL = "#1D9E75";
export const PAGE_BACKGROUND = "#F4F6F9";

/** Border of the held (amber) Tone, used on alerts. A border only, never text. */
export const HELD_BORDER = "#EF9F27";

/** Amber-brown text for "Review payment" on a white row. */
export const REVIEW_LINK_COLOR = "#854F0B";

/** Each Tone is dark text on a light background. */
export const TONES = {
  sent: { backgroundColor: "#EAF3DE", color: "#27500A" },
  held: { backgroundColor: "#FAEEDA", color: "#633806" },
  danger: { backgroundColor: "#FCEBEB", color: "#791F1F" },
  info: { backgroundColor: "#E6F1FB", color: "#0C447C" },
  teal: { backgroundColor: "#E1F5EE", color: "#085041" },
  neutral: { backgroundColor: "#EEF0F3", color: "#343A40" },
};

export type ToneName = keyof typeof TONES;
