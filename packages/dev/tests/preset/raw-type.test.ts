import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { match } from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { designLanguages } from "@spinjs/theme";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => string | null | Promise<string | null>;
};

/**
 * Removed raw type utilities are strict-build errors: the dead class names
 * the style to wear instead, so the refusal tells the author how to fix it.
 */

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-raw-type-"));
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "probe" }));
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text, "utf8");
  }
  return root;
}

async function stylesheetStage(
  stages: readonly ViteOptions[],
): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("spin/styles.css")) != null) return stage;
  }
  return stages[0]!;
}

async function buildMessage(
  root: string,
  options: Parameters<typeof spin.vite>[0],
): Promise<{ message: string; css: string }> {
  const stages = spin.vite(options) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });
  const id = await plugin.resolveId!("spin/styles.css");
  assert(id);
  try {
    const css = (await plugin.load!(id)) as string;
    return { message: "", css };
  } catch (error) {
    return { message: error instanceof Error ? error.message : String(error), css: "" };
  }
}

const RAW_TYPE = {
  "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
  "src/index.html": '<p class="text-sm font-mono">hi</p>\n',
};

test("removed type utilities fail the strict build with a style suggestion", async () => {
  const root = await fixture(RAW_TYPE);
  try {
    const { message } = await buildMessage(root, {
      content: { filesystem: [`${root}/src/**/*.html`] },
    });
    match(message, /text-sm/, "the error names the removed size utility");
    match(message, /font-mono/, "the error names the removed family utility");
    match(message, /src\/index\.html/, "the error names the file");
    // The build scanner reads raw text, so the suggestion is the value match
    // without the element-default refinement the lint adds beside it.
    match(message, /textStyle: "[a-z-]+"/, "the error suggests a declared style to spend");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
