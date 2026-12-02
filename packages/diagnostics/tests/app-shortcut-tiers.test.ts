import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual, ok } from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { clearIntegrationCache, loadSpinIntegration } from "@spinjs/server/project";
import { analyzeStrictClasses, type StrictAnalysis } from "../../build/src/strict-classes.ts";
import { lintFiles, type LintReport } from "../src/service.ts";
import type { Diagnostic } from "../src/engine.ts";
import {
  checkAppShortcutTiers,
  type ZoneVocabulary,
} from "../src/zone.ts";

const vocab: ZoneVocabulary = {
  variants: new Set(),
  hasShortcut: () => false,
  tiers: new Map([["bg-primary", "skin"], ["p-4", "spacing"]]),
  coreOf: (cls) => cls.split(":").pop() ?? cls,
};

async function app(
  field: "appShortcuts" | "shortcuts",
  name: string,
  expansion: string,
): Promise<{ root: string; source: string }> {
  const root = await mkdtemp(join(tmpdir(), "spin-app-shortcut-tiers-"));
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "spin.ts"),
    [
      "export default {",
      "  themes: {},",
      '  utilities: ["layout", "spacing"],',
      `  ${field}: ${JSON.stringify({ [name]: expansion })},`,
      "};",
      "",
    ].join("\n"),
  );
  const source = `export function Page() { return <div className="${name}">ok</div>; }\n`;
  await writeFile(join(root, "src/Page.tsx"), source);
  await loadSpinIntegration(root);
  return { root, source };
}

async function buildZone(root: string, source: string, name: string, expansion: string): Promise<StrictAnalysis> {
  return analyzeStrictClasses({
    files: new Map([[join(root, "src/Page.tsx"), source]]),
    matched: new Set(),
    themes: { minimal: designLanguages["minimal"]! },
    shortcuts: { [name]: expansion.split(/\s+/) },
    root,
  });
}

function zoneFindings(report: LintReport): Diagnostic[] {
  return report.findings.filter((finding) => finding.messageId === "zone");
}

test("checkAppShortcutTiers expands variant groups and skips unrestricted policies", () => {
  const shortcuts = { sneaky: "hover:(bg-primary p-4)" };
  deepStrictEqual(
    checkAppShortcutTiers(shortcuts, ["layout", "spacing"], vocab),
    [{ shortcut: "sneaky", cls: "hover:bg-primary" }],
  );
  deepStrictEqual(checkAppShortcutTiers(shortcuts, "*", vocab), []);
  deepStrictEqual(checkAppShortcutTiers(undefined, ["layout", "spacing"], vocab), []);
});

test("a layout-only app shortcut passes both gates when it only spends allowed tiers", async () => {
  const { root, source } = await app("appShortcuts", "page-stack", "flex flex-col gap-4");
  try {
    const analysis = await buildZone(root, source, "page-stack", "flex flex-col gap-4");
    deepStrictEqual(analysis.zoned, []);

    const report = await lintFiles([join(root, "spin.ts"), join(root, "src/Page.tsx")]);
    deepStrictEqual(zoneFindings(report), []);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("an app shortcut painting outside its tiers fails both gates and names the token", async () => {
  const { root, source } = await app("appShortcuts", "sneaky-card", "bg-primary p-4");
  try {
    const analysis = await buildZone(root, source, "sneaky-card", "bg-primary p-4");
    ok(
      analysis.zoned.some((entry) =>
        entry.cls === "sneaky-card (bg-primary)" && entry.file.endsWith("spin.ts")
      ),
      "the build gate names the shortcut and denied token at spin.ts",
    );

    const report = await lintFiles([join(root, "spin.ts"), join(root, "src/Page.tsx")]);
    const findings = zoneFindings(report);
    ok(findings.length > 0, "the linter reports the app shortcut");
    for (const finding of findings) {
      assert.equal(finding.file, join(root, "spin.ts"));
      assert.equal(finding.ruleId, "spin/closed-vocabulary");
      assert.equal(finding.severity, "error");
      ok(finding.message.includes("sneaky-card"), "the message names the shortcut");
      ok(finding.message.includes("bg-primary"), "the message names the denied token");
    }
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("a design-system shortcut stays unrestricted in a layout-only app", async () => {
  const { root, source } = await app("shortcuts", "ds-card", "bg-surface p-4");
  try {
    const analysis = await buildZone(root, source, "ds-card", "bg-surface p-4");
    deepStrictEqual(analysis.zoned, []);

    const report = await lintFiles([join(root, "spin.ts"), join(root, "src/Page.tsx")]);
    deepStrictEqual(zoneFindings(report), []);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});
