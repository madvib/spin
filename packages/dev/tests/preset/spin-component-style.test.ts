import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { minimalLanguage } from "@spinjs/theme";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => Promise<string | null> | string | null;
};

async function stylesheetStage(stages: readonly ViteOptions[]): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("uno.css")) != null) return stage;
  }
  return stages[0]!;
}

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-spin-style-"));
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "probe" }));
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text, "utf8");
  }
  return root;
}

test(".spin <style> fails plugin sheet generation", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "spin/components/bad.spin": [
      "<style>",
      ".bad { padding: 12px; }",
      "</style>",
      '<div class="bad">x</div>',
      "",
    ].join("\n"),
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("uno.css");
    assert(id);
    await assert.rejects(() => Promise.resolve(plugin.load!(id!)), /<style>/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("project spin/primitives/*.css compiles into @layer primitives via Uno shared sheet", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "spin/primitives/pager-dot.css": [
      '.pager-dot[aria-current="true"] {',
      "  @apply w-4;",
      "}",
      "",
    ].join("\n"),
    "src/index.html": '<button class="pager-dot" aria-current="true">1</button>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("uno.css");
    assert(id);
    const css = (await plugin.load!(id)) as string;
    const primitivesSection = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
    assert(
      primitivesSection.includes('.pager-dot[aria-current="true"]'),
      `primitives layer contains project primitive selector:\n${primitivesSection}`,
    );
    assert(
      /width:\s*var\(--spacing-4\)/.test(primitivesSection),
      `primitives layer contains @apply width:\n${primitivesSection}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("card primitive emits surface CSS under card tag", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "src/App.tsx": "export const App = () => <card><card-title>Hi</card-title></card>;\n",
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.tsx`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("uno.css");
    assert(id);
    const css = (await plugin.load!(id)) as string;
    const primitivesSection = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
    assert(
      /card\{[^}]*background-color:var\(--color-surface-raised\)/.test(primitivesSection),
      `primitives layer emits card surface:\n${primitivesSection.slice(0, 400)}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
