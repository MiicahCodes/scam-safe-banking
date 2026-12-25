import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

// The root layout loads Google fonts at build time; tests only need the metadata.
vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "geist" }),
  Geist_Mono: () => ({ variable: "geist-mono" }),
}));

const APP = path.join(process.cwd(), "src", "app");

describe("favicon", () => {
  it("PD-2.6: icon.svg holds the navy square and the teal mark", () => {
    const file = path.join(APP, "icon.svg");
    expect(existsSync(file)).toBe(true);
    const svg = readFileSync(file, "utf8").toUpperCase();
    expect(svg).toContain("#042C53");
    expect(svg).toContain("#1D9E75");
  });

  it("PD-2.6: the default favicon.ico is gone", () => {
    expect(existsSync(path.join(APP, "favicon.ico"))).toBe(false);
  });
});

describe("page titles", () => {
  it("PD-2.7: the root layout has the default title and the title template", async () => {
    const { metadata } = await import("../app/layout");
    expect(metadata.title).toEqual({ default: "Harborlight Bank", template: "%s · Harborlight Bank" });
  });

  const SCREEN_TITLES: [string, string][] = [
    ["send", "Send money"],
    ["questions", "Before you send"],
    ["held", "Payment on hold"],
    ["sent", "Payment sent"],
    ["cancelled", "Payment cancelled"],
    ["check", "Check a message"],
    ["health", "Health check"],
  ];

  it.each(SCREEN_TITLES)("PD-2.7: src/app/%s/layout.tsx exports the title %s", async (folder, title) => {
    expect(existsSync(path.join(APP, folder, "layout.tsx"))).toBe(true);
    const layout = await import(`../app/${folder}/layout`);
    expect(layout.metadata.title).toBe(title);
  });

  it("PD-2.7: not-found.tsx exports the title Page not found · Harborlight Bank", async () => {
    expect(existsSync(path.join(APP, "not-found.tsx"))).toBe(true);
    const file = "not-found";
    const notFound = await import(`../app/${file}`);
    expect(notFound.metadata.title).toBe("Page not found · Harborlight Bank");
  });
});
