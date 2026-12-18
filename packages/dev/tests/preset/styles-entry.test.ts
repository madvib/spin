import { afterEach, test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { designLanguages } from "@spinjs/theme";
import { setProjectRoot } from "@spinjs/server/procedures";
import { spin } from "../../src/plugin/plugin.ts";
import { run } from "../../src/cli/main.ts";
import { rpcHandler } from "../../src/api/index.ts";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string, importer?: string) => string | null | Promise<string | null>;
  load?: (id: string) => Promise<string | null> | string | null;
};

const roots: string[] = [];

afterEach(async () => {
  for (const dir of roots.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-styles-entry-"));
  roots.push(root);
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "probe" }));
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text, "utf8");
  }
  return root;
}

async function stylesheetStage(stages: readonly ViteOptions[]): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("spin/styles.css")) != null) return stage;
  }
  return stages[0]!;
}





test("governed CSS import guard rejects raw .css files unless excluded", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin.ts": `export default { themes: {}, include: ["!src/legacy/**"] };\n`,
    "src/hack.css": ".hack { color: red; }\n",
    "src/legacy/vendor.css": ".legacy { color: blue; }\n",
  });

  const stages = spin.vite({
    content: { filesystem: [] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });
  // The stylesheet load owns the async integration discovery; the CSS guard
  // reads the warmed cache on the synchronous hook.
  await plugin.load!((await plugin.resolveId!("spin/styles.css"))!);

  await assert.rejects(
    async () => plugin.load!(`${root}/src/hack.css`),
    /raw CSS file "src\/hack\.css" cannot be imported directly/,
  );
  deepStrictEqual(await plugin.load!(`${root}/src/legacy/vendor.css`), null);
});


const IMPORTED_LAYERS = ["reset", "theme", "primitives", "default, alias: utilities"];

function layersOf(css: string): string[] {
  return [...css.matchAll(/\/\* layer: ([^*]+) \*\//g)]
    .map((match) => (match[1] as string).trim())
    .filter((layer) => IMPORTED_LAYERS.includes(layer));
}




