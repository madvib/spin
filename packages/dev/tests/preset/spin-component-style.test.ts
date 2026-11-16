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

test(".spin <style> compiles into @layer primitives via Uno shared sheet", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "spin/components/pager.spin": [
      "<style>",
      '.indicator[aria-current="true"] {',
      "  @apply w-4;",
      "}",
      "</style>",
      '<button class="indicator" aria-current="true">1</button>',
      "",
    ].join("\n"),
    "src/index.html": "<probe-pager></probe-pager>\n",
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
      primitivesSection.includes('probe-pager .indicator[aria-current="true"]'),
      `primitives layer scopes compiled .spin selector under tag:\n${primitivesSection}`,
    );
    assert(
      /width:\s*var\(--spacing-4\)/.test(primitivesSection),
      `primitives layer contains @apply width:\n${primitivesSection}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test(".spin <style> with raw literal fails plugin sheet generation", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "spin/components/bad.spin": [
      "<style>",
      ".bad {",
      "  padding: 12px;",
      "}",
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
    await assert.rejects(() => Promise.resolve(plugin.load!(id!)), /padding: 12px/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("compiled .spin styles emit when the tag is assembled at runtime", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "spin/components/pager.spin": [
      "<style>",
      '.indicator[aria-current="true"] {',
      "  @apply w-4;",
      "}",
      "</style>",
      '<button class="indicator" aria-current="true">1</button>',
      "",
    ].join("\n"),
    "src/index.html": "<script>const tag = 'probe' + '-pager';</script>\n",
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
      primitivesSection.includes('probe-pager .indicator[aria-current="true"]'),
      `primitives layer scopes compiled .spin selector under a runtime tag:\n${primitivesSection}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test(".spin <style> from an included file is compiled under the including tag", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(minimalLanguage),
    "spin/components/card.spin": '<include file="./_body.spin" />\n',
    "spin/components/_body.spin": [
      "<style>",
      '.indicator[aria-current="true"] {',
      "  @apply w-4;",
      "}",
      "</style>",
      '<button class="indicator" aria-current="true">1</button>',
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
    const css = (await plugin.load!(id)) as string;
    const primitivesSection = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
    assert(
      primitivesSection.includes('probe-card .indicator[aria-current="true"]'),
      `primitives layer scopes an included .spin selector under the including tag:\n${primitivesSection}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
