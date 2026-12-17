import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { designLanguages } from "@spinjs/theme";
import { clearOverlay } from "@spinjs/server/project";

// The overlay cell is process-global; start and end clean so a leak from
// another file cannot poison these assertions.
beforeEach(() => clearOverlay());
afterEach(() => clearOverlay());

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
  const root = await mkdtemp(join(import.meta.dir, ".tmp-spints-"));
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "probe" }));
  for (const [name, text] of Object.entries(files)) {
    await mkdir(join(root, dirname(name)), { recursive: true });
    await writeFile(join(root, name), text);
  }
  return root;
}

function spinTs(extra: string): string {
  return `export default { themes: { minimal: ${JSON.stringify(designLanguages.minimal)} }${extra} };\n`;
}

async function loadCss(root: string, options?: Parameters<typeof spin.vite>[0]): Promise<string> {
  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.tsx`] },
    ...options,
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });
  const id = await plugin.resolveId!("spin/styles.css");
  assert(id);
  const css = await plugin.load!(id!);
  assert.equal(typeof css, "string");
  return css as string;
}

test("spin.ts include negation governs the app and leaves legacy files out of scope", async () => {
  const root = await fixture({
    "spin.ts": spinTs(`, include: ["!src/legacy/**"]`),
    "src/App.tsx":
      'import { ui } from "@spinjs/spinnaret";\nexport const App = () => <div className={ui({ display: "flex" })}>ok</div>;\n',
    "src/legacy/Old.tsx":
      'export const Old = () => <div className="zzz-unknown-xyz">legacy</div>;\n',
  });
  try {
    const css = await loadCss(root);
    assert.match(css, /\.u-display_flex/);
    // The legacy tree stays silent, but the same class in a
    // governed file fails the build.
    await writeFile(
      join(root, "src/App.tsx"),
      'export const App = () => <div className="zzz-unknown-xyz">bad</div>;\n',
    );
    await assert.rejects(loadCss(root), /zzz-unknown-xyz/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("omitted include governs legacy files too", async () => {
  const root = await fixture({
    "spin.ts": spinTs(""),
    "src/legacy/Old.tsx":
      'export const Old = () => <div className="zzz-unknown-xyz">legacy</div>;\n',
  });
  try {
    await assert.rejects(loadCss(root), /zzz-unknown-xyz/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("malformed spin.ts fails the build loudly instead of falling back to embedded spin", async () => {
  const root = await fixture({
    "spin.ts": "export default { themes: {}, brand: 42 };\n",
    "src/App.tsx": 'export const App = () => <div className="flex gap-4">ok</div>;\n',
  });
  try {
    await assert.rejects(loadCss(root), /"brand" must be a non-empty string/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("explicit options.themes wins over spin.ts", async () => {
  const root = await fixture({
    "spin.ts": spinTs(""),
    "src/App.tsx":
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "minimal-ui/tokens";\nexport const a = ui({ color: tokens.color.primary });\n',
  });
  const override = JSON.parse(JSON.stringify(designLanguages.minimal)) as Record<string, unknown>;
  ((override["color"] as Record<string, unknown>)["primary"] as Record<string, unknown>)["$value"] = "#123456";
  try {
    const css = await loadCss(root, { themes: { minimal: override as never } });
    assert.match(css, /--color-primary: #123456/);
    // Verbatim themes replace the whole stack: with no themes served,
    // the spent token resolves nowhere and the build reports it.
    await assert.rejects(loadCss(root, { themes: {} }), /color\.primary/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("spin.ts utility tiers leave component skin and host layout compiling", async () => {
  const root = await fixture({
    "spin.ts": spinTs(`, utilities: ["layout", "spacing"]`),
    "spin/components/panel.spin":
      '<script lang="ts">import { ui } from "@spinjs/spin";\nimport { tokens } from "minimal-ui/tokens";</script>\n<div class={ui({ backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}><slot></slot></div>\n',
    "src/App.tsx":
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "minimal-ui/tokens";\nexport const App = () => <div className={ui({ display: "flex", gap: tokens.spacing[4] })}><probe-panel /></div>;\n',
  });
  try {
    await loadCss(root);
    await writeFile(
      join(root, "src/App.tsx"),
      'export const App = () => <div className="bg-primary">bad</div>;\n',
    );
    await assert.rejects(loadCss(root), /bg-primary/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("spin.ts utility tiers fail host ui() paint while component skin still compiles", async () => {
  const root = await fixture({
    "spin.ts": spinTs(`, utilities: ["layout", "spacing"]`),
    "spin/components/panel.spin":
      '<script lang="ts">import { ui } from "@spinjs/spin";\nimport { tokens } from "minimal-ui/tokens";</script>\n<div class={ui({ backgroundColor: tokens.color.surface_raised })}><slot></slot></div>\n',
    "src/App.tsx":
      'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "minimal-ui/tokens";\nexport const App = () => <div className={ui({ display: "flex", gap: tokens.spacing[4] })}><probe-panel /></div>;\n',
  });
  try {
    await loadCss(root);
    const host = join(root, "src/App.tsx");
    const text = [
      'import { ui } from "@spinjs/spinnaret";',
      'import { tokens } from "minimal-ui/tokens";',
      'export const App = () => <div className={ui({ display: "flex", backgroundColor: tokens.color.primary })}>bad</div>;',
      "",
    ].join("\n");
    await writeFile(host, text);
    let error = "";
    try {
      await loadCss(root);
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
    }
    assert.match(error, /ui\(\) property "backgroundColor"/);
    assert.match(error, /src\/App\.tsx:3:/);
    assert.match(error, /skin tier/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
