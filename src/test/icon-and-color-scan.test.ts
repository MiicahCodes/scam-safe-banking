import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// PD-1.6 and PD-1.7: chip colors come from the theme only, and icons are Tabler outline icons.
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(name) ? [full] : [];
  });
}

const ROOT = path.resolve(__dirname, "..");
const FILES = [...sourceFiles(path.join(ROOT, "app")), ...sourceFiles(path.join(ROOT, "components"))].filter(
  (file) => !/theme\.ts$|colors\.ts$/.test(file),
);

describe("Source scans", () => {
  it("PD-1.6: no Badge or StatusChip sets a color prop", () => {
    const offenders: string[] = [];
    for (const file of FILES) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/<(Badge|StatusChip)\b[^>]*?\scolor=(?:"[^"]*"|\{[^}]*\})/g)) {
        offenders.push(`${path.relative(ROOT, file)}: ${match[0].slice(0, 80)}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("PD-1.7: every icon comes from @tabler/icons-react and none is a Filled icon", () => {
    const offenders: string[] = [];
    for (const file of FILES) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g)) {
        const [, names, from] = match;
        const iconNames = names.split(",").map((n) => n.trim().split(/\s+as\s+/)[0]).filter((n) => /^Icon[A-Z0-9]/.test(n));
        if (iconNames.length > 0 && from !== "@tabler/icons-react") offenders.push(`${file}: ${from}`);
        for (const name of iconNames) if (/Filled$/.test(name)) offenders.push(`${file}: ${name}`);
      }
      if (/from\s*"(react-icons[^"]*|@mantine\/[^"]*icons[^"]*|lucide-react)"/.test(source)) offenders.push(`${file}: other icon library`);
    }
    expect(offenders).toEqual([]);
  });
});
