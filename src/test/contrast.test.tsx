import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEFAULT_THEME, mergeMantineTheme } from "@mantine/core";
import { renderScreen } from "./renderScreen";
import { AA_NORMAL_TEXT, contrastRatio } from "./contrast";
import { cssVariablesResolver, theme } from "../app/theme";
import { ACCOUNT, BAD_URL, answerCheck, ok } from "./apiFixtures";
import * as api from "../lib/api";
import CheckPage from "../app/check/page";
import DashboardPage from "../app/page";

// UP-02: secondary text, error text, and badge text each meet 4.5:1 against their background.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
beforeEach(() => {
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

const WHITE = "#ffffff";
const effectiveTheme = mergeMantineTheme(DEFAULT_THEME, theme);

function ratioText(label: string, ratio: number): string {
  return `${label} has contrast ${ratio.toFixed(2)}:1, needs ${AA_NORMAL_TEXT}:1`;
}

describe("Contrast — colors set in the theme", () => {
  it("UP-02: secondary (dimmed) grey text passes 4.5:1 on white", () => {
    const dimmed = cssVariablesResolver(effectiveTheme).light["--mantine-color-dimmed"];
    const ratio = contrastRatio(dimmed, WHITE);

    expect(ratio, ratioText(`dimmed ${dimmed}`, ratio)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });

  it("UP-02: placeholder text passes 4.5:1 on white", () => {
    const placeholder = cssVariablesResolver(effectiveTheme).light["--mantine-color-placeholder"];
    const ratio = contrastRatio(placeholder, WHITE);

    expect(ratio, ratioText(`placeholder ${placeholder}`, ratio)).toBeGreaterThanOrEqual(
      AA_NORMAL_TEXT,
    );
  });

  it("UP-02: error and red button text (red shade 6) passes 4.5:1 on white", () => {
    const red = effectiveTheme.colors.red[6];
    const ratio = contrastRatio(red, WHITE);

    expect(ratio, ratioText(`red ${red}`, ratio)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });
});

describe("Contrast — badges on screen", () => {
  const user = userEvent.setup();

  async function checkMessage(code: string, message: string) {
    if (code) await user.type(screen.getByLabelText("Reference code"), code);
    await user.type(screen.getByLabelText("Paste the message here"), message);
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("What we found");
  }

  /** Badge colors come from the theme as CSS variables, not from inline color styles. */
  function expectBadgesToPass(container: HTMLElement) {
    const badges = container.querySelectorAll<HTMLElement>(".mantine-Badge-root");
    expect(badges.length).toBeGreaterThan(0);

    for (const badge of badges) {
      const label = `badge "${badge.textContent}"`;
      expect(badge.style.color, `${label} sets an inline text color`).toBe("");
      expect(badge.style.backgroundColor, `${label} sets an inline background`).toBe("");

      const color = badge.style.getPropertyValue("--badge-color");
      const background = badge.style.getPropertyValue("--badge-bg");
      expect(color, `${label} has no theme text color`).not.toBe("");
      expect(background, `${label} has no theme background`).not.toBe("");
      const ratio = contrastRatio(color, background);
      expect(ratio, ratioText(label, ratio)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    }
  }

  it("UP-02: the 'We sent this' and 'Dangerous link' badges pass 4.5:1", async () => {
    const { container } = renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", `Click ${BAD_URL}`);

    expectBadgesToPass(container);
  });

  it("UP-02: the 'No record' badge passes 4.5:1", async () => {
    const { container } = renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-9999", "Pay now");

    expectBadgesToPass(container);
  });

  it("UP-02: the 'No reference code' badge passes 4.5:1", async () => {
    const { container } = renderScreen(<CheckPage />);
    await checkMessage("", "Pay now");

    expectBadgesToPass(container);
  });

  it("UP-02: the Dashboard 'Demo' badge passes 4.5:1", () => {
    const { container } = renderScreen(<DashboardPage />);

    expectBadgesToPass(container);
  });
});
