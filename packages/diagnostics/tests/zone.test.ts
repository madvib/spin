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
  checkUtilitiesZone,
  resolveFileZone,
  zoneDenies,
  zoneKindOf,
  type ZoneKind,
  type ZoneVocabulary,
} from "../src/zone.ts";
import { factsForFile, forgetFacts } from "../src/provider.ts";
import { lintFiles } from "../src/service.ts";
import { tierOfProp } from "@spinjs/spinnaret";

const vocab: ZoneVocabulary = {
  variants: new Set(["primary", "striped"]),
  tiers: new Map([
    ["flex", "layout"],
    ["gap-4", "layout"],
    ["p-4", "layout"],
    ["bg-primary", "skin"],
    ["shadow-md", "skin"],
    ["underline", "skin"],
  ]),
  coreOf: (cls) => cls.split(":").pop()!,
};

test("zone kinds classify variants, icons, type voices, and tiers", () => {
  const kinds: Record<string, ZoneKind> = {
    "flex": "layout",
    "gap-4": "layout",
    "p-4": "layout",
    "bg-primary": "skin",
    "hover:bg-primary": "skin",
    "shadow-md": "skin",
    "underline": "skin",
    "type-body": "type-voice",
    "md:type-title": "type-voice",
    "primary": "variant",
    "striped": "variant",
    "i-lucide-check": "icon",
    "not-a-class": "unknown",
  };
  for (const [cls, kind] of Object.entries(kinds)) {
    deepStrictEqual(zoneKindOf(cls, vocab), kind, `${cls} kinds as ${kind}`);
  }
});

test("layout zone denies paint and type voices", () => {
  for (const kind of ["skin", "structure", "type-voice"] as const) {
    assert.equal(zoneDenies("layout", kind), true, `layout denies ${kind}`);
    assert.equal(zoneDenies("all", kind), false, `all allows ${kind}`);
  }
  for (
    const kind of ["variant", "icon", "layout", "spacing", "unknown"] as const
  ) {
    assert.equal(zoneDenies("layout", kind), false, `layout allows ${kind}`);
  }
});

async function zonedProject(utilities?: "layout" | "all"): Promise<string> {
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
      ...(utilities === undefined ? {} : { utilities: utilities === "all" ? "*" : ["layout", "spacing"] }),
    })};\n`,
  );
  await writeFile(
    join(root, "src/Page.tsx"),
    [
      "export function Page() {",
      '  return <div className="flex gap-4 bg-primary type-body"><button className="primary">Go</button></div>;',
      "}",
    ].join("\n"),
  );
  await writeFile(
    join(root, "spin/components/panel.spin"),
    '<div class="bg-primary type-body rounded-md shadow-sm p-4">ok</div>\n',
  );
  await writeFile(
    join(root, "spin/primitives/custom.css"),
    ".custom { @apply bg-primary; }\n",
  );
  await loadSpinIntegration(root);
  forgetFacts(root);
  return root;
}

test("utilities:layout gates skin in host templates while allowing layout, variants, and components", async () => {
  const root = await zonedProject("layout");
  try {
    deepStrictEqual(resolveFileZone(root, join(root, "src/Page.tsx")), "host");
    deepStrictEqual(resolveFileZone(root, join(root, "spin/components/panel.spin")), "component");
    deepStrictEqual(resolveFileZone(root, join(root, "spin/primitives/custom.css")), "component");

    const hostPath = join(root, "src/Page.tsx");
    const hostFindings = checkUtilitiesZone(
      factsForFile(hostPath),
      {
        tag: "div",
        classes: ["flex", "gap-4", "bg-primary", "type-body"],
        position: { line: 2, column: 10 },
      },
      hostPath,
    );
    deepStrictEqual(
      hostFindings.map((f) => f.data["cls"]),
      ["type-body"],
    );

    const componentPath = join(root, "spin/components/panel.spin");
    const compFindings = checkUtilitiesZone(
      factsForFile(componentPath),
      {
        tag: "div",
        classes: ["bg-primary", "type-body", "rounded-md", "shadow-sm", "p-4"],
        position: { line: 1, column: 1 },
      },
      componentPath,
    );
    deepStrictEqual(compFindings, []);

    const report = await lintFiles([hostPath]);
    const zoneMessages = report.findings.filter((f) => f.messageId === "zone");
    deepStrictEqual(zoneMessages.length, 0);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("catalog tiers say what a property does", () => {
  deepStrictEqual(tierOfProp("display"), "layout");
  deepStrictEqual(tierOfProp("gap"), "layout");
  deepStrictEqual(tierOfProp("color"), "skin");
  deepStrictEqual(tierOfProp("backgroundColor"), "skin");
  deepStrictEqual(tierOfProp("fontSize"), "structure");
  deepStrictEqual(tierOfProp("textStyle"), undefined);
});

test("typed zone: layout policy denies skin and type props in host ui() calls", async () => {
  const root = await zonedProject("layout");
  try {
    const host = join(root, "src/Page.tsx");
    await writeFile(
      host,
      [
        'import { ui } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "spin/tokens";',
        'export const Page = () => <div className={ui({ display: "flex", gap: tokens.spacing[2], color: tokens.color.primary, textStyle: "body" })}>Go</div>;',
        "",
      ].join("\n"),
    );
    const report = await lintFiles([host]);
    deepStrictEqual(
      report.findings
        .filter((f) => f.messageId === "zone")
        .map((f) => f.message.match(/`(\w+)` is not a layout/)?.[1]),
      ["color", "textStyle"],
    );

    const comp = join(root, "spin/components/panel.ts");
    await writeFile(
      comp,
      [
        'import { ui } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "spin/tokens";',
        "export const Panel = () => ui({ color: tokens.color.primary });",
        "",
      ].join("\n"),
    );
    const compReport = await lintFiles([comp]);
    deepStrictEqual(compReport.findings.filter((f) => f.messageId === "zone"), []);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("an invalid utilities value in spin.ts is rejected loudly by lintFiles", async () => {
  const root = await zonedProject("all");
  try {
    await writeFile(
      join(root, "spin.ts"),
      `export default ${JSON.stringify({
        themes: { brand: shippedLanguage },
        utilities: "strict",
      })};\n`,
    );
    clearIntegrationCache(root);
    await assert.rejects(
      lintFiles([join(root, "src/Page.tsx")]),
      /"utilities" must be "\*" or an array of utility tier names/,
    );
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});
