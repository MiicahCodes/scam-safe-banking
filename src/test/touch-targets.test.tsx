import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { heightInPixels } from "./css";
import { YesNoQuestion } from "../components/YesNoQuestion";
import SendPage from "../app/send/page";
import CheckPage from "../app/check/page";

// UP-01: every interactive element is at least 44px tall, and its text is 18px or larger.
// jsdom has no layout, so these tests read the sizes the theme sets on each element.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

describe("Yes/No options", () => {
  it("UP-01: each option is at least 44px tall", () => {
    const { container } = renderScreen(
      <YesNoQuestion text="Is this a test?" value={null} onChange={() => {}} />,
    );

    const labels = container.querySelectorAll<HTMLElement>(".mantine-SegmentedControl-label");
    expect(labels).toHaveLength(2);
    for (const label of labels) {
      expect(heightInPixels(label.style.minHeight), `"${label.textContent}" min-height`).toBeGreaterThanOrEqual(44);
    }
  });

  it("UP-01: each option uses 18px text or larger", () => {
    const { container } = renderScreen(
      <YesNoQuestion text="Is this a test?" value={null} onChange={() => {}} />,
    );

    const labels = container.querySelectorAll<HTMLElement>(".mantine-SegmentedControl-label");
    for (const label of labels) {
      expect(label.style.fontSize, `"${label.textContent}" font size`).toMatch(
        /font-size-(md|lg|xl)\)/,
      );
    }
  });
});

describe("Back links", () => {
  it("UP-01: the back link on Send money is at least 44px tall", () => {
    renderScreen(<SendPage />);

    const link = screen.getByRole("link", { name: /Back to account/ });

    expect(heightInPixels(link.style.minHeight), "back link min-height").toBeGreaterThanOrEqual(44);
  });

  it("UP-05: the back link on Check a message is at least 44px tall", () => {
    renderScreen(<CheckPage />);

    const link = screen.getByRole("link", { name: /Back to account/ });

    expect(heightInPixels(link.style.minHeight), "back link min-height").toBeGreaterThanOrEqual(44);
  });
});
