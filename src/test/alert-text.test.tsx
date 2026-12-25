import { beforeEach, describe, it, expect, vi } from "vitest";
import { DEFAULT_THEME, mergeMantineTheme } from "@mantine/core";
import { ALERT_SCREENS } from "./alertScreens";
import { AA_NON_TEXT, contrastRatio } from "./contrast";
import { theme } from "../app/theme";
import * as api from "../lib/api";
import { answerCheck } from "./apiFixtures";

// UP-01 and UP-02: alert text is 18px or larger, and the icon in an amber alert is dark.
// Mantine sets alert text to 16px and colors the icon amber, so the theme has to change both.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
beforeEach(() => {
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

const BASE_SIZE = "var(--mantine-font-size-md)";
const effectiveTheme = mergeMantineTheme(DEFAULT_THEME, theme);
// The lightest amber shade is what an amber alert is tinted with.
const AMBER_ALERT_BACKGROUND = effectiveTheme.colors["harbor-amber"][0];

describe("Alert text size", () => {
  for (const { name, render } of ALERT_SCREENS) {
    it(`UP-01: the ${name} alert title and text are 18px`, async () => {
      const container = await render();
      const text = container.querySelectorAll<HTMLElement>(
        ".mantine-Alert-title, .mantine-Alert-message",
      );

      expect(text.length).toBeGreaterThan(0);
      for (const element of text) {
        expect(element.style.fontSize, `alert text "${element.textContent}"`).toBe(BASE_SIZE);
      }
    });
  }
});

describe("Alert icon color", () => {
  for (const { name, render } of ALERT_SCREENS) {
    it(`UP-02: the ${name} alert icon is dark and passes 3:1 on the alert background`, async () => {
      const container = await render();
      const icon = container.querySelector<HTMLElement>(".mantine-Alert-icon");

      expect(icon, "alert icon").not.toBeNull();
      expect(icon?.style.color, "alert icon color").not.toBe("");
      const ratio = contrastRatio(icon!.style.color, AMBER_ALERT_BACKGROUND);
      expect(ratio, `icon contrast ${ratio.toFixed(2)}:1, needs ${AA_NON_TEXT}:1`).toBeGreaterThanOrEqual(
        AA_NON_TEXT,
      );
    });
  }
});
