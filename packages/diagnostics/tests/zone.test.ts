import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { clearIntegrationCache, loadSpinIntegration } from "@spinjs/server/project";
import shippedLanguage from "../../theme/src/languages/editorial.json" with {
  type: "json",
};
import {
  resolveFileZone,
  projectUtilitiesPolicy,
} from "../src/zone.ts";
import { lintFiles } from "../src/service.ts";
import {
  tierOfUiProp,
  typedZoneViolations,
  utilitiesPolicyAllows,
} from "@spinjs/spinnaret";

test("ui props map to the catalog tiers", () => {
  deepStrictEqual(tierOfUiProp("display"), "layout");
  deepStrictEqual(tierOfUiProp("gap"), "layout");
  deepStrictEqual(tierOfUiProp("color"), "skin");
  deepStrictEqual(tierOfUiProp("backgroundColor"), "skin");
  deepStrictEqual(tierOfUiProp("fontSize"), "structure");
  deepStrictEqual(tierOfUiProp("textStyle"), "structure");
  deepStrictEqual(tierOfUiProp("notAProperty"), undefined);
});

test("layout policy allows layout and spacing, denies paint and type scale", () => {
  assert.equal(utilitiesPolicyAllows(["layout", "spacing"], "layout"), true);
  assert.equal(utilitiesPolicyAllows(["layout", "spacing"], "skin"), false);
  assert.equal(utilitiesPolicyAllows(["layout", "spacing"], "structure"), false);
  assert.equal(utilitiesPolicyAllows("*", "skin"), true);
  assert.equal(utilitiesPolicyAllows(["spacing"], "layout"), true);
  assert.equal(utilitiesPolicyAllows(["skin"], "layout"), false);
  assert.equal(utilitiesPolicyAllows(["structure"], "skin"), false);
});

test("typed zone diagnostics locate the offending ui() property", () => {
  const source = [
    'import { ui } from "@spinjs/spinnaret";',
    'export const a = ui({ display: "flex", color: "red" });',
  ].join("\n");
  const [violation] = typedZoneViolations(source, "src/Page.tsx", ["layout", "spacing"]);
  assert(violation !== undefined, "color is denied");
  deepStrictEqual(violation.prop, "color");
  deepStrictEqual(violation.tier, "skin");
  deepStrictEqual(violation.line, 2);
  deepStrictEqual(violation.column, source.split("\n")[1]!.indexOf("color:") + 1);
});

test("states and textStyle are checked through the same typed path", () => {
  const source = [
    'import { ui } from "@spinjs/spinnaret";',
    'export const a = ui({ display: "flex", states: { hover: { backgroundColor: "red" } }, textStyle: "body" });',
  ].join("\n");
  const violations = typedZoneViolations(source, "src/Page.tsx", ["layout"]);
  deepStrictEqual(
    violations.map((v) => v.prop).sort(),
    ["backgroundColor", "textStyle"],
  );
});

async function zonedProject(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-zone-"));
  await mkdir(join(root, "spin/brand"), { recursive: true });
  await mkdir(join(root, "spin/components"), { recursive: true });
  await mkdir(join(root, "spin/primitives"), { recursive: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "spin/brand/tokens.json"), JSON.stringify(shippedLanguage));
  await writeFile(
    join(root, "spin.ts"),
    `export default ${JSON.stringify({
      themes: { brand: shippedLanguage },
      utilities: ["layout", "spacing"],
    })};\n`,
  );
  await loadSpinIntegration(root);
  return root;
}

test("host ui() skin props fail the service while component files stay unrestricted", async () => {
  const root = await zonedProject();
  try {
    const host = join(root, "src/Page.tsx");
    deepStrictEqual(resolveFileZone(root, host), "host");
    deepStrictEqual(projectUtilitiesPolicy(root), ["layout", "spacing"]);
    await writeFile(
      host,
      [
        'import { ui } from "@spinjs/spinnaret";',
        'export const Page = () => ui({ display: "flex", gap: 4, color: "red" });',
        "",
      ].join("\n"),
    );
    const report = await lintFiles([host]);
    const zone = report.findings.filter((finding) => finding.messageId === "zone");
    deepStrictEqual(zone.map((finding) => finding.ruleId), ["spin/closed-vocabulary"]);
    deepStrictEqual(zone[0]?.line, 2);
    assert.match(zone[0]?.message ?? "", /"color"/);
    assert.match(zone[0]?.message ?? "", /skin tier/);

    const component = join(root, "spin/components/panel.ts");
    deepStrictEqual(resolveFileZone(root, component), "component");
    await writeFile(
      component,
      [
        'import { ui } from "@spinjs/spinnaret";',
        'export const Panel = () => ui({ color: "red", textStyle: "body" });',
        "",
      ].join("\n"),
    );
    const componentReport = await lintFiles([component]);
    deepStrictEqual(componentReport.findings.filter((f) => f.messageId === "zone"), []);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});
