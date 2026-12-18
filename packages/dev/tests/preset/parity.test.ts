import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { designLanguages } from "@spinjs/theme";

const repo = new URL("../../../../", import.meta.url).pathname;
const referenceRoot = `${repo}apps/reference/`;

/**
 * The hooks the test drives, shaped as the plugin hands them over.
 *
 * Unplugin's own types union each hook with an "object hook" form that a
 * framework's filter sets; this drives the plain callable form, which is
 * what every bundler calls.
 */
type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  buildStart?: () => Promise<void> | void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => string | null | Promise<string | null>;
};

/**
 * The stage that owns the sheet: the one whose `resolveId` claims it.
 *
 * `spin.vite()` composes the components-pre and stylesheet-post stages, so
 * the test drives the one that answers the stylesheet id — not the first
 * stage, whose async `resolveId` answers a Promise for every id.
 */
async function stylesheetStage(
  stages: readonly ViteOptions[],
  probeId = "minimal-ui/styles.css",
): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.(probeId)) != null) return stage;
  }
  return stages[0]!;
}

/** The reference app's config, expressed against `spin()` instead of Uno. */
const PLUGIN_INCLUDE = [
  /\.(vue|svelte|[jt]sx?|vine.ts|mdx?|astro|elm|php|phtml|marko|html)($|\?)/,
];

async function referencePlugin(): Promise<ViteOptions> {
  // The test drives the stage that owns the sheet.
  const dir = await mkdtemp(join(tmpdir(), "spin-parity-"));
  const configPath = join(dir, "spin.ts");
  await writeFile(
    configPath,
    `import { designLanguages } from ${JSON.stringify(`file://${repo}packages/theme/src/index.ts`)};\nexport default { themes: designLanguages };\n`,
  );
  const stages = spin.vite({
    config: configPath,
    content: {
      filesystem: [
        `${repo}packages/primitives/src/fixtures/*.examples.ts`,
        "src/**/*.{tsx,ts}",
      ],
      pipeline: { include: PLUGIN_INCLUDE },
    },
  }) as unknown as ViteOptions[];
  const options = await stylesheetStage(stages);
  options.configResolved?.({ root: referenceRoot, command: "serve" });
  return options;
}

test("the id the app imports resolves to the plugin's own module", async () => {
  const plugin = await referencePlugin();
  deepStrictEqual(await plugin.resolveId!("minimal-ui/styles.css"), "/__spin.css");
  deepStrictEqual(await plugin.resolveId!("uno.css"), null);
});

test("an id the app does not import is left to someone else", async () => {
  const plugin = await referencePlugin();
  deepStrictEqual(await plugin.resolveId!("/src/app.tsx"), null);
});

test("a project without themes in config reads brand directories from disk", async () => {
  // The out-of-the-box path: a brand dropped in `spin/` is live with no
  // config, which is the shape a real app has.
  const root = await mkdtemp(join(tmpdir(), "spin-"));
  await mkdir(`${root}/spin/brand`, { recursive: true });
  const doc = structuredClone(designLanguages.minimal) as Record<
    string,
    Record<string, Record<string, string>>
  >;
  doc.color.primary.$value = "#b91c1c";
  await writeFile(
    `${root}/spin/brand/tokens.json`,
    JSON.stringify(doc),
  );
  await mkdir(`${root}/src`, { recursive: true });
  await writeFile(
    `${root}/src/app.ts`,
    'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "brand-ui/tokens";\nexport const a = ui({ color: tokens.color.primary });\n',
  );
  const stages = spin.vite() as unknown as ViteOptions[];
  for (const stage of stages) {
    stage.configResolved?.({ root, command: "serve" });
    await stage.buildStart?.();
  }
  const plugin = await stylesheetStage(stages, "brand-ui/styles.css");
  const css = (await plugin.load!((await plugin.resolveId!("brand-ui/styles.css"))!)) as string;
  assert(
    css.includes("--color-primary: #b91c1c"),
    "the disk theme's primary lands in the sheet",
  );
  await rm(root, { recursive: true });
});

test("the boot theme's variables are declared at the root", async () => {
  // A custom property cannot inherit upward. Scoped only to `[data-theme]`,
  // the variables are invisible to `body {}` — so the typography primitives'
  // own base rule falls back to the browser's default font, which is how a
  // studio chrome ends up rendering in Times. The first theme is the one the
  // app boots with, so it is also written at root.
  const plugin = await referencePlugin();
  const css = (await plugin.load!((await plugin.resolveId!("spin/styles.css"))!)) as string;
  // The root theme's block is a default now (`:where(:root)`), so a theme in
  // force beats it — but it still carries the boot theme's variables for the
  // page as a whole.
  const roots = [...css.matchAll(/:where\(:root\) \{([^}]*)\}/g)].map((m) => m[1] ?? "").join("\n");
  assert(
    roots.includes("--color-primary:"),
    "the root block carries the boot theme's variables",
  );
  assert(
    roots.includes("--font-family-sans:"),
    "which is what lets `body {}` resolve a font-family at all",
  );
});
