import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { IconAlertTriangle, IconPhone } from "@tabler/icons-react";
import { renderScreen } from "./renderScreen";
import { heightInPixels } from "./css";
import { isSentenceCase } from "./sentenceCase";
import { StatusChip } from "../components/StatusChip";
import { Banner } from "../components/Banner";
import { ScreenHero } from "../components/ScreenHero";
import { DetailRows } from "../components/DetailRows";
import { FindingRow } from "../components/FindingRow";
import { PhoneButton } from "../components/PhoneButton";
import { BANK_PHONE_HREF } from "../lib/bank";
import { TONES } from "../lib/colors";
import { LINK_FINDINGS, PHONE_FINDINGS } from "../lib/messageFindingText";
import { SAMPLE_MESSAGES } from "../lib/sampleMessages";

const ICON = <IconAlertTriangle data-testid="icon" />;

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

/** True when the Tone's background shows up in the rendered markup or the injected styles. */
function usesToneBackground(container: HTMLElement, tone: keyof typeof TONES): boolean {
  const html = (container.innerHTML + document.head.innerHTML).toLowerCase();
  const hex = TONES[tone].backgroundColor.toLowerCase();
  return html.includes(hex) || html.includes(hexToRgb(hex));
}

const FINDING_LABELS = [
  ...Object.values(LINK_FINDINGS).flatMap((f) => (f ? [f.label] : [])),
  ...Object.values(PHONE_FINDINGS).flatMap((f) => (f ? [f.label] : [])),
];
const STATUS_LABELS = ["Sent", "Held"];
const SAMPLE_LABELS = SAMPLE_MESSAGES.map((m) => m.label);
const ALL_CHIP_LABELS = [...FINDING_LABELS, ...STATUS_LABELS, ...SAMPLE_LABELS];

describe("StatusChip", () => {
  it("PD-14.4: shows its text with the Tone as its variant", () => {
    const { container } = renderScreen(<StatusChip tone="held">Held</StatusChip>);

    expect(screen.getByText("Held")).toBeInTheDocument();
    expect(container.querySelector('[data-variant="held"]')).not.toBeNull();
    expect(usesToneBackground(container, "held")).toBe(true);
  });

  it.each(ALL_CHIP_LABELS)("PD-14.4: renders the full label %j through StatusChip", (label) => {
    const { container } = renderScreen(<StatusChip tone="neutral">{label}</StatusChip>);

    const chip = container.querySelector('[data-variant="neutral"]');
    expect(chip?.textContent).toBe(label);
  });
});

describe("Chip labels", () => {
  it("PD-14.4: the verdict tables, status labels, and samples all have labels to check", () => {
    expect(FINDING_LABELS.length).toBeGreaterThanOrEqual(6);
    expect(SAMPLE_LABELS).toHaveLength(3);
  });

  it.each(ALL_CHIP_LABELS)("PD-14.2: %j is in sentence case", (label) => {
    expect(isSentenceCase(label), label).toBe(true);
  });

  it("PD-14.2: the helper rejects title case, all caps, and a lower-case start", () => {
    expect(isSentenceCase("Dangerous Link Found")).toBe(false);
    expect(isSentenceCase("DANGEROUS LINK")).toBe(false);
    expect(isSentenceCase("dangerous link")).toBe(false);
    expect(isSentenceCase("Not found by the FCC")).toBe(true);
    expect(isSentenceCase("Real Harborlight statement")).toBe(true);
  });
});

describe("Banner", () => {
  it("PD-1.6: shows the title and text, a hidden icon, and the Tone background", () => {
    const { container } = renderScreen(
      <Banner tone="held" icon={ICON} title="Before you send">
        Take a moment.
      </Banner>,
    );

    expect(screen.getByText("Before you send")).toBeInTheDocument();
    expect(screen.getByText("Take a moment.")).toBeInTheDocument();
    expect(screen.getByTestId("icon").closest("[aria-hidden='true']")).not.toBeNull();
    expect(usesToneBackground(container, "held")).toBe(true);
  });

  it("PD-1.6: uses the role it is given", () => {
    renderScreen(<Banner tone="danger" icon={ICON} title="Be careful" role="alert" />);

    expect(screen.getByRole("alert")).toHaveTextContent("Be careful");
  });
});

describe("ScreenHero", () => {
  it("PD-1.6: shows the title as a heading, the subtitle, a hidden icon, and the Tone", () => {
    const { container } = renderScreen(
      <ScreenHero tone="sent" icon={ICON} title="Payment sent" subtitle="It is on its way." />,
    );

    expect(screen.getByRole("heading", { name: "Payment sent" })).toBeInTheDocument();
    expect(screen.getByText("It is on its way.")).toBeInTheDocument();
    expect(screen.getByTestId("icon").closest("[aria-hidden='true']")).not.toBeNull();
    expect(usesToneBackground(container, "sent")).toBe(true);
  });

  it("PD-1.6: works without a subtitle", () => {
    renderScreen(<ScreenHero tone="info" icon={ICON} title="We can't find that page" />);

    expect(screen.getByRole("heading", { name: "We can't find that page" })).toBeInTheDocument();
  });
});

describe("DetailRows", () => {
  it("PD-1.6: shows each label with its value", () => {
    renderScreen(
      <DetailRows
        rows={[
          { label: "To", value: "Alex Rivera" },
          { label: "Amount", value: "$600.00" },
        ]}
      />,
    );

    for (const text of ["To", "Alex Rivera", "Amount", "$600.00"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});

describe("FindingRow", () => {
  it("PD-1.6: shows the label as a chip, the text, a hidden icon, and the Tone", () => {
    const { container } = renderScreen(
      <FindingRow icon={ICON} tone="danger" label="Dangerous link found">
        The message contains a link that has been flagged.
      </FindingRow>,
    );

    expect(screen.getByText("Dangerous link found")).toBeInTheDocument();
    expect(screen.getByText("The message contains a link that has been flagged.")).toBeInTheDocument();
    expect(screen.getByTestId("icon").closest("[aria-hidden='true']")).not.toBeNull();
    expect(usesToneBackground(container, "danger")).toBe(true);
  });
});

describe("PhoneButton", () => {
  it.each(["filled", "outline", "link"] as const)("PD-1.6: the %s form is a tel: link at least 44px tall", (variant) => {
    renderScreen(<PhoneButton variant={variant} label="Call us first" />);

    const link = screen.getByRole("link", { name: /Call us first/ });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(heightInPixels(link.style.minHeight), "min-height").toBeGreaterThanOrEqual(44);
  });

  it("PD-1.7: contains a hidden Tabler phone icon and shows the sublabel", () => {
    renderScreen(<PhoneButton variant="filled" label="Call us first" sublabel="1-800-555-0199" />);

    const link = screen.getByRole("link", { name: /Call us first/ });
    expect(link.querySelector("svg.tabler-icon-phone, svg.tabler-icon-phone-call")).not.toBeNull();
    expect(link.querySelector("svg")?.closest("[aria-hidden='true']") ?? link.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
  });

  it("PD-1.7: a test icon of the same family is a Tabler phone icon", () => {
    // Guards the selector above: Tabler names its svg class after the icon.
    const { container } = renderScreen(<IconPhone />);

    expect(container.querySelector("svg.tabler-icon-phone")).not.toBeNull();
  });
});
