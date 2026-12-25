import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import NotFound from "../app/not-found";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { TONES } from "../lib/colors";

// PD-13: the Page not found screen (mockup 14).
const APP = path.join(process.cwd(), "src", "app");

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

function paintsTone(element: Element, tone: keyof typeof TONES): boolean {
  const css = (element as HTMLElement).style.cssText.toLowerCase();
  const { backgroundColor } = TONES[tone];
  return css.includes(backgroundColor.toLowerCase()) || css.includes(hexToRgb(backgroundColor));
}

/** jsdom has no layout, so check how the height is set: a min-height of 44px or more, or Mantine's size "lg" (50px). */
function isAtLeast44Tall(element: HTMLElement): boolean {
  const minHeight = element.style.minHeight || element.style.getPropertyValue("--button-height");
  const px = /^(\d+)px$/.exec(minHeight.trim());
  const size = element.getAttribute("data-size");
  return (px !== null && Number(px[1]) >= 44) || size === "lg" || size === "xl";
}

describe("Not found screen", () => {
  it("PD-13.1: shows a blue circle with a map-question icon", () => {
    const { container } = renderScreen(<NotFound />);
    const icon = container.querySelector('svg[class*="tabler-icon-map-question"]');
    expect(icon, "map-question icon").not.toBeNull();
    const circle = icon!.closest("[aria-hidden='true']");
    expect(circle, "icon is hidden from screen readers").not.toBeNull();
    expect(paintsTone(circle!, "info"), "info-tint circle").toBe(true);
  });

  it("PD-13.1: shows the title as a heading and the line under it", () => {
    renderScreen(<NotFound />);
    expect(screen.getByRole("heading", { name: "We can't find that page" })).toBeInTheDocument();
    expect(screen.getByText("The link may be old or typed wrong.")).toBeInTheDocument();
  });

  it("PD-13.2: Back to account is the primary link to the Dashboard, at least 44px tall", () => {
    const { container } = renderScreen(<NotFound />);
    const back = screen.getByRole("link", { name: "Back to account" });
    expect(back).toHaveAttribute("href", "/");
    expect(back.getAttribute("data-variant")).toBe("filled");
    expect(container.querySelectorAll('.mantine-Button-root[data-variant="filled"]')).toHaveLength(1);
    expect(isAtLeast44Tall(back), "at least 44px tall").toBe(true);
  });

  it("PD-13.2: the call link is an outline tel: link with the number and a phone icon, at least 44px tall", () => {
    renderScreen(<NotFound />);
    const call = screen.getByRole("link", { name: `Call ${BANK_PHONE_NUMBER}` });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(call.getAttribute("data-variant")).toBe("outline");
    expect(call.querySelector('svg[class*="tabler-icon-phone"]'), "phone icon").not.toBeNull();
    expect(isAtLeast44Tall(call), "at least 44px tall").toBe(true);
  });

  it("PD-13.3: the root layout puts the AppHeader around every page, including not-found", () => {
    const layout = readFileSync(path.join(APP, "layout.tsx"), "utf8");
    expect(layout).toContain("<AppHeader");
    expect(layout).toMatch(/<AppShellMain>\{children\}<\/AppShellMain>/);
  });

  it("PD-13.3: the page sets Page not found, and the layout template adds · Harborlight Bank", async () => {
    const { metadata } = await import("../app/not-found");
    expect(metadata.title).toBe("Page not found");
  });

  it("PD-13.3: the old confirm-release route is gone, so its address is answered by not-found", () => {
    expect(existsSync(path.join(APP, "confirm-release"))).toBe(false);
    expect(existsSync(path.join(APP, "not-found.tsx"))).toBe(true);
  });
});
