import { beforeEach, describe, it, expect, vi } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_THEME, mergeMantineTheme } from "@mantine/core";
import { ALERT_SCREENS } from "./alertScreens";
import { theme } from "../app/theme";
import * as api from "../lib/api";
import { answerCheck } from "./apiFixtures";

// UP-01 and UP-02: the amber alert styles are set once, in the theme.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
beforeEach(() => {
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

const effectiveTheme = mergeMantineTheme(DEFAULT_THEME, theme);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(name) ? [path] : [];
  });
}

describe("Amber alert styles", () => {
  it("UP-02: the theme sets the alert title and message color", () => {
    const styles = effectiveTheme.components.Alert?.styles as
      | { title?: { color?: string }; message?: { color?: string } }
      | undefined;

    expect(styles?.title?.color, "theme Alert title color").toBeTruthy();
    expect(styles?.message?.color, "theme Alert message color").toBeTruthy();
  });

  it("UP-02: no screen or component sets its own alert colors", () => {
    const root = process.cwd();
    const offenders = [...sourceFiles(join(root, "src/app")), ...sourceFiles(join(root, "src/components"))]
      .filter((file) => readFileSync(file, "utf8").includes("--mantine-color-dark"))
      .map((file) => file.replace(root + "/", ""));

    expect(offenders).toEqual([]);
  });

  it("UP-01: the icon is the same size on every alert", async () => {
    const sizes = new Set<string>();
    for (const { render } of ALERT_SCREENS) {
      const container = await render();
      const icon = container.querySelector<SVGElement>(".mantine-Alert-icon svg");
      sizes.add(icon?.getAttribute("width") ?? "none");
      container.remove();
    }

    expect([...sizes]).toHaveLength(1);
  });
});
