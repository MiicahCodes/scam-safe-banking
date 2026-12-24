import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { BANK_PHONE_NUMBER } from "../lib/bank";

// UP-15, UP-18, UP-21: the bank phone number lives in one place.

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "test" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("bank phone number", () => {
  it("UP-15: is the fictional 555-01xx number", () => {
    expect(BANK_PHONE_NUMBER).toBe("1-800-555-0199");
  });

  it("UP-15: is written in exactly one source file", () => {
    const filesWithNumber = sourceFiles(join(process.cwd(), "src")).filter((file) =>
      readFileSync(file, "utf8").includes("555-0199"),
    );

    expect(filesWithNumber.map((file) => file.replace(process.cwd() + "/", ""))).toEqual([
      "src/lib/bank.ts",
    ]);
  });
});
