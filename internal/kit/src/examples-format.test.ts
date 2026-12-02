import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "bun:test";
import { formatExampleHtml } from "./code.ts";

const COMPONENTS_SRC = resolve(
  import.meta.dir,
  "../../../packages/components/src",
);

function collectSpinFiles(dir: string, insideExamples = false): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...collectSpinFiles(path, insideExamples || entry.name === "examples"));
    } else if (insideExamples && entry.name.endsWith(".spin")) {
      found.push(path);
    }
  }
  return found;
}

test("every .spin example is formatter-clean", () => {
  const files = collectSpinFiles(COMPONENTS_SRC);
  expect(files.length).toBeGreaterThan(100);

  for (const file of files) {
    const raw = readFileSync(file, "utf8");
    const once = formatExampleHtml(raw);
    expect(formatExampleHtml(once)).toBe(once);
    expect(once).not.toContain(">/>");
    expect(once).not.toMatch(/…\(\d+ chars\)/);
  }
});
