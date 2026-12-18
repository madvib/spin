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
    if ((await stage.resolveId?.("spin/styles.css")) != null) return stage;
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
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    await assert.rejects(() => Promise.resolve(plugin.load!(id!)), /<style>/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


