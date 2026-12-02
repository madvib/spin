import { afterEach, test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { designLanguages } from "@spinjs/theme";
import { spinComponentsStage, SPIN_COMPONENTS_ID } from "@spinjs/build";
import { clearIntegrationCache } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

const MINIMAL = designLanguages["minimal"]!;
const roots: string[] = [];

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string, importer?: string) => string | null | Promise<string | null>;
  load?: (id: string) => Promise<string | null> | string | null;
};

type ComponentStage = {
  vite?: { configResolved?: (config: { root: string }) => void };
  buildStart?: () => Promise<void> | void;
  load?: (id: string) => Promise<string | null> | string | null;
  transform?: (
    source: string,
    id: string,
  ) => Promise<{ code: string } | null> | { code: string } | null;
};

afterEach(async () => {
  for (const root of roots.splice(0)) {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

async function stylesheetStage(stages: readonly ViteOptions[]): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("uno.css")) != null) return stage;
  }
  return stages[0]!;
}

async function fixture(): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-styles-prefix-"));
  roots.push(root);
  const files: Record<string, string> = {
    "ds/tokens.json": JSON.stringify(MINIMAL),
    "ds/styles.css": [
      '@import "@spinjs/dev/reset.css";',
      '@import "@spinjs/dev/theme.css";',
      '@import "@spinjs/dev/utilities.css";',
      "",
    ].join("\n"),
    "ds/parent/primitives/ds-badge.css": ".ds-badge {\n  @apply p-2;\n}\n",
    "ds/primitives/ds-badge.css": ".ds-badge {\n  @apply p-4;\n}\n",
    "ds/primitives/callout.css": ".callout {\n  @apply p-4;\n}\n",
    "ds/components/notice.spin": '<p class="p-4">notice</p>\n',
    "src/index.html": '<div class="callout ds-badge">note</div>\n',
    "spin.ts": [
      `import tokens from "./ds/tokens.json" with { type: "json" };`,
      `import { join } from "node:path";`,
      `const dsRoot = join(import.meta.dirname, "ds");`,
      `export default {`,
      `  themes: { acme: tokens },`,
      `  brand: "acme",`,
      `  dsRoot,`,
      `  prefix: "acme",`,
      `  componentsDir: join(dsRoot, "components"),`,
      `  componentsDirs: [join(dsRoot, "components")],`,
      `  primitivesDirs: [join(dsRoot, "parent/primitives"), join(dsRoot, "primitives")],`,
      `  stylesFile: join(dsRoot, "styles.css"),`,
      `  include: ["!ds/**"],`,
      `};`,
      "",
    ].join("\n"),
  };
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text, "utf8");
  }
  return root;
}

test("a design system's stylesFile and layered primitives drive CSS without a local entry", async () => {
  const root = await fixture();
  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });

  const css = (await plugin.load!("/__uno.css")) as string;
  const primitives = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(/\.callout\b/.test(primitives), `missing DS primitive sheet:\n${primitives}`);
  const badgeRules = [...primitives.matchAll(/\.ds-badge[^{]*\{[^}]*\}/g)]
    .map((match) => match[0] ?? "");
  assert(badgeRules.length > 0, `missing nested DS primitive sheet:\n${primitives}`);
  assert(badgeRules.some((rule) => rule.includes("var(--spacing-4)")), "child DS sheet wins");
  assert(badgeRules.every((rule) => !rule.includes("var(--spacing-2)")), "parent DS sheet is overridden");
});

test("a design system's prefix and componentsDir control the compiled tag", async () => {
  const root = await fixture();
  const stage = spinComponentsStage({}) as unknown as ComponentStage;
  stage.vite?.configResolved?.({ root });
  await stage.buildStart?.();

  const module = await stage.load?.(`\0${SPIN_COMPONENTS_ID}`);
  assert.equal(module, 'import "/ds/components/notice.spin";\n');

  const file = join(root, "ds/components/notice.spin");
  const source = await readFile(file, "utf8");
  const compiled = await stage.transform?.(source, `${file}?spin-component`);
  assert(compiled !== null && compiled !== undefined);
  assert.match(compiled.code, /define\("acme-notice"/);

  await writeFile(
    join(root, "spin.ts"),
    [
      `import tokens from "./ds/tokens.json" with { type: "json" };`,
      `import { join } from "node:path";`,
      `export default {`,
      `  themes: { acme: tokens },`,
      `  brand: "acme",`,
      `  prefix: "orbit",`,
      `  componentsDir: join(import.meta.dirname, "ds/components"),`,
      `};`,
      "",
    ].join("\n"),
  );
  clearIntegrationCache(root);
  const reloaded = await stage.transform?.(source, `${file}?spin-component`);
  assert(reloaded !== null && reloaded !== undefined);
  assert.match(reloaded.code, /define\("orbit-notice"/);
});
