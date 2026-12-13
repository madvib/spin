import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { lintFiles } from "@spinjs/diagnostics";
import { designLanguages } from "@spinjs/theme";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => Promise<string | null> | string | null;
};

async function stylesheetStage(stages: readonly ViteOptions[]): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("spin/styles.css")) != null) return stage;
  }
  return stages[0]!;
}

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-scoping-"));
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "probe" }));
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text, "utf8");
  }
  return root;
}

test("spin.ts include negation shields legacy files from strictClasses and lintFiles while governed files fail", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin.ts": 'export default { themes: {}, utilities: "*", include: ["**/*", "!src/legacy/**"] };\n',
    "src/legacy/MantineWidget.tsx":
      'export const MantineWidget = () => <div className="mantine-Button-root">legacy</div>;\n',
    "src/App.tsx":
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const App = () => <div className={ui({ backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>ok</div>;\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.tsx`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const css = await plugin.load!(id);
    assert.equal(typeof css, "string");

    const lintReport = await lintFiles([
      join(root, "src/legacy/MantineWidget.tsx"),
      join(root, "src/App.tsx"),
    ]);
    deepStrictEqual(lintReport.findings, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("governed unknown class fails strictClasses and lintFiles offers a non-destructive include remedy", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin.ts": 'export default { themes: {}, include: ["**/*", "!src/legacy/**"] };\n',
    "src/App.tsx":
      'export const App = () => <div className="mantine-Button-root">unexcluded</div>;\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.tsx`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    await assert.rejects(() => Promise.resolve(plugin.load!(id!)), /mantine-Button-root/);

    const lintReport = await lintFiles([join(root, "src/App.tsx")]);
    deepStrictEqual(lintReport.findings.length, 1);
    deepStrictEqual(lintReport.findings[0]?.fix, undefined);
    assert.deepStrictEqual(
      lintReport.findings[0]?.remedy,
      "Replace `mantine-Button-root` with a typed ui() call or a semantic primitive. If this file contains legacy non-Spin UI, exclude its path via `!` negations in `include` in `spin.ts` instead of suppressing with shortcuts.",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("spin.ts opt-in include governs migrated files and spin components while legacy files stay out of extraction", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin.ts": 'export default { themes: {}, utilities: "*", include: ["src/migrated/**"] };\n',
    "src/legacy/MantineWidget.tsx":
      'export const MantineWidget = () => <div className="mantine-Button-root">legacy</div>;\n',
    "src/legacy/legacy.spin":
      '<div class="mantine-Button-root">legacy</div>\n',
    "src/migrated/Ok.tsx":
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const Ok = () => <div className={ui({ backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}><probe-menu /></div>;\n',
    "spin/components/menu.spin":
      '<script lang="ts">import { ui } from "@spinjs/runtime";\nimport { tokens } from "spin/tokens";</script>\n<button type="button" class={ui({ backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>Menu</button>\n',
  });
  const loadUnoCss = async (): Promise<string> => {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.tsx`, `${root}/src/**/*.spin`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const css = await plugin.load!(id!);
    assert.equal(typeof css, "string");
    return css as string;
  };
  try {
    const css = await loadUnoCss();
    assert.match(css, /\.u-backgroundColor_color\\\.surface/);
    await rm(join(root, "src/legacy"), { recursive: true, force: true });
    deepStrictEqual(await loadUnoCss(), css);
    await writeFile(
      join(root, "src/migrated/Bad.tsx"),
      'export const Bad = () => <div className="mantine-Button-root">bad</div>;\n',
    );
    await assert.rejects(loadUnoCss(), /mantine-Button-root/);
    await rm(join(root, "src/migrated/Bad.tsx"), { force: true });
    await writeFile(
      join(root, "spin/components/menu.spin"),
      '<button type="button" class="mantine-Button-root">Menu</button>\n',
    );
    await assert.rejects(loadUnoCss(), /mantine-Button-root/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("spin.ts utilities policy leaves component skin compiling; dead classes still fail beside it", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin.ts": 'export default { themes: {}, utilities: ["layout", "spacing"] };\n',
    "spin/components/panel.spin":
      '<script lang="ts">import { ui } from "@spinjs/runtime";\nimport { tokens } from "spin/tokens";</script>\n<div class={ui({ backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}><slot></slot></div>\n',
    "src/Host.tsx":
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const Host = () => <div className={ui({ display: "flex", gap: tokens.spacing[4] })}><probe-panel><button>Go</button></probe-panel></div>;\n',
  });
  const loadCss = async (): Promise<string> => {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.tsx`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    return (await plugin.load!(id!)) as string;
  };
  try {
    await loadCss();
    // Dead classes fail even beside skin styling (no short-circuit).
    await writeFile(
      join(root, "src/Host.tsx"),
      'export const Host = () => <div className="bg-primary not-a-class">bad</div>;\n',
    );
    let err = "";
    try {
      await loadCss();
    } catch (e) {
      err = e instanceof Error ? e.message : String(e);
    }
    assert.match(err, /not-a-class/);
    assert.match(err, /bg-primary/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
