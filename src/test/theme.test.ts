import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { DEFAULT_THEME, mergeMantineTheme } from "@mantine/core";
import { BRAND_NAVY, BRAND_TEAL, PAGE_BACKGROUND, TONES } from "../lib/colors";
import { cssVariablesResolver, theme } from "../app/theme";

// Badge styles are read from the theme object, not from a rendered DOM, because jsdom has no layout.

const effectiveTheme = mergeMantineTheme(DEFAULT_THEME, theme);

function steering(file: string): string {
  return readFileSync(join(process.cwd(), ".kiro", "steering", file), "utf8");
}

function sameColor(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/** Turns a Mantine radius (a size name, a number, or "12px") into pixels. */
function radiusInPixels(radius: string | number): number {
  if (typeof radius === "number") return radius;
  const named = effectiveTheme.radius[radius];
  const value = named ?? radius;
  // Mantine writes sizes as "calc(0.5rem * var(--mantine-scale))", so read the first number and unit.
  const match = value.match(/(\d*\.?\d+)(rem|px)/);
  if (!match) throw new Error(`Cannot read the radius "${value}"`);
  return parseFloat(match[1]) * (match[2] === "rem" ? 16 : 1);
}

type StyleRecord = Record<string, unknown>;

function asRecord(value: unknown): StyleRecord {
  return value && typeof value === "object" ? (value as StyleRecord) : {};
}

/** Reads the Badge `styles` as an object, calling it first when the theme writes it as a function. */
function badgeStyles(): { root: StyleRecord; label: StyleRecord } {
  const styles: unknown = theme.components?.Badge?.styles;
  const resolved = typeof styles === "function" ? styles(effectiveTheme, {}, {}) : styles;
  const all = asRecord(resolved);
  return { root: asRecord(all.root), label: asRecord(all.label) };
}

/** Lists each rule in a style block that would cut off or shout a Chip label. */
function chipStyleProblems(style: StyleRecord): string[] {
  const problems: string[] = [];
  if (style.whiteSpace === "nowrap") problems.push("white-space: nowrap");
  if (style.textOverflow === "ellipsis") problems.push("text-overflow: ellipsis");
  if (style.textTransform === "uppercase") problems.push("text-transform: uppercase");
  if (style.height !== undefined && style.height !== "auto") problems.push("a fixed height");
  return problems;
}

describe("Theme — brand colors and shape", () => {
  it("PD-1.1: the primary color is navy #042C53", () => {
    const shades = effectiveTheme.colors[effectiveTheme.primaryColor];

    expect(sameColor(shades[6], BRAND_NAVY)).toBe(true);
    expect(sameColor(BRAND_NAVY, "#042C53")).toBe(true);
  });

  it("PD-1.1: the accent is teal #1D9E75", () => {
    const shades = effectiveTheme.colors["harbor-teal"];

    expect(shades, "the theme has no harbor-teal color").toBeDefined();
    expect(sameColor(shades[6], BRAND_TEAL)).toBe(true);
    expect(sameColor(BRAND_TEAL, "#1D9E75")).toBe(true);
  });

  it("PD-1.1: the page background is #F4F6F9", () => {
    const body = cssVariablesResolver(effectiveTheme).light["--mantine-color-body"];

    expect(body, "the theme sets no page background").toBeDefined();
    expect(sameColor(body, PAGE_BACKGROUND)).toBe(true);
    expect(sameColor(PAGE_BACKGROUND, "#F4F6F9")).toBe(true);
  });

  it("PD-1.1: cards have corners of 12 to 16 px", () => {
    const radius = radiusInPixels(effectiveTheme.defaultRadius);

    expect(radius).toBeGreaterThanOrEqual(12);
    expect(radius).toBeLessThanOrEqual(16);
  });
});

describe("Theme — Tone values", () => {
  it("PD-1.1: the Tones use the values from the design", () => {
    expect(TONES).toEqual({
      sent: { backgroundColor: "#EAF3DE", color: "#27500A" },
      held: { backgroundColor: "#FAEEDA", color: "#633806" },
      danger: { backgroundColor: "#FCEBEB", color: "#791F1F" },
      info: { backgroundColor: "#E6F1FB", color: "#0C447C" },
      teal: { backgroundColor: "#E1F5EE", color: "#085041" },
      neutral: { backgroundColor: "#EEF0F3", color: "#343A40" },
    });
  });
});

describe("Theme — Chip (Badge) styles", () => {
  it("PD-14.1: a Chip grows in height and its text wraps, with nothing hidden", () => {
    const { root } = badgeStyles();

    expect(root.height).toBe("auto");
    expect(root.whiteSpace).toBe("normal");
    expect(root.textOverflow).toBe("clip");
    expect(root.overflow).toBe("visible");
    expect(root.textTransform).toBe("none");
  });

  it("PD-14.1: the inner label wraps the same way", () => {
    const { label } = badgeStyles();

    expect(label.whiteSpace).toBe("normal");
    expect(label.textOverflow).toBe("clip");
    expect(label.overflow).toBe("visible");
    expect(label.textTransform).toBe("none");
  });

  it("PD-14.3: the Chip styles have no nowrap, ellipsis, fixed height, or uppercase", () => {
    const { root, label } = badgeStyles();

    expect(chipStyleProblems(root)).toEqual([]);
    expect(chipStyleProblems(label)).toEqual([]);
  });

  it("PD-14.3: the check catches each bad rule", () => {
    expect(chipStyleProblems({ whiteSpace: "nowrap" })).toEqual(["white-space: nowrap"]);
    expect(chipStyleProblems({ textOverflow: "ellipsis" })).toEqual(["text-overflow: ellipsis"]);
    expect(chipStyleProblems({ height: "28px" })).toEqual(["a fixed height"]);
    expect(chipStyleProblems({ textTransform: "uppercase" })).toEqual([
      "text-transform: uppercase",
    ]);
    expect(chipStyleProblems({ height: "auto", whiteSpace: "normal" })).toEqual([]);
  });
});

describe("Steering files", () => {
  it("PD-1.8: ui.md lists the new colors", () => {
    const ui = steering("ui.md").toLowerCase();

    for (const color of [BRAND_NAVY, BRAND_TEAL, PAGE_BACKGROUND]) {
      expect(ui, `ui.md does not list ${color}`).toContain(color.toLowerCase());
    }
  });

  it("PD-1.8: ui.md no longer lists the old navy #1B3A5C or amber #E8A838", () => {
    const ui = steering("ui.md").toLowerCase();

    expect(ui).not.toContain("#1b3a5c");
    expect(ui).not.toContain("#e8a838");
  });

  it("PD-1.9: product.md lists the PD- requirement ID prefix", () => {
    expect(steering("product.md")).toContain("`PD-`");
  });

  it("PD-1.9: conventions.md lists polish as a commit scope", () => {
    expect(steering("conventions.md")).toContain("`polish`");
  });
});
