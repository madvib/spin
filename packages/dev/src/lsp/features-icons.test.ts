import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import {
  guessGlyphRef,
  iconFindingsFor,
  iconNamesFor,
  iconStringAt,
} from "./features-icons.ts";

test("icon strings complete from the brand map over the starter", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-icons-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "icons.json"),
      JSON.stringify({ $extends: "minimal", icons: { logo: "./logo.svg" } }),
    );
    const names = iconNamesFor(root);
    assert.ok(names.includes("close"), "starter names resolve");
    assert.ok(names.includes("logo"), "brand names resolve");
    deepStrictEqual(iconStringAt('  const a = icon("cl', 20)?.prefix, "cl");
    assert.equal(iconStringAt("  const a = ui({", 16), undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("unknown names diagnose with an add-to-map fix", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-icons-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "icons.json"),
      JSON.stringify({ $extends: "minimal", icons: {} }),
    );
    const [finding] = iconFindingsFor(
      join(root, "src", "a.ts"),
      'import { icon } from "spin/icons";\nexport const a = icon("rocket");\n',
      root,
    );
    assert.ok(finding !== undefined, "unknown name reports");
    deepStrictEqual(finding?.ruleId, "spin/unknown-icon");
    assert.ok(finding?.fix !== undefined, "fix offered");
    deepStrictEqual(finding?.fix?.file, join(root, "spin", "acme", "icons.json"));
    const applied = JSON.parse(finding.fix.text) as { icons: Record<string, string> };
    assert.equal(applied.icons["rocket"], guessGlyphRef("rocket"));
    deepStrictEqual(
      iconFindingsFor(join(root, "src", "a.ts"), 'export const a = icon("close");\n', root),
      [],
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
