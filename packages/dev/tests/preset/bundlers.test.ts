import { test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import type * as PluginModule from "../../src/plugin/plugin.ts";
import type * as AliasesModule from "../../src/plugin/workspace-aliases.ts";

test("unplugin bundler adapters instantiate spin plugin stages cleanly", () => {
  const vitePlugins = spin.vite();
  assert.equal(Array.isArray(vitePlugins), true);
  assert.equal(vitePlugins.length, 2);

  const rolldownPlugins = spin.rolldown();
  assert.equal(Array.isArray(rolldownPlugins), true);
  assert.equal(rolldownPlugins.length, 2);

  const rollupPlugins = spin.rollup();
  assert.equal(Array.isArray(rollupPlugins), true);
  assert.equal(rollupPlugins.length, 2);

  const esbuildPlugin = spin.esbuild();
  assert.equal(typeof esbuildPlugin.setup, "function");

  const webpackPlugin = spin.webpack();
  assert.equal(typeof webpackPlugin.apply, "function");

  const rspackPlugin = spin.rspack();
  assert.equal(typeof rspackPlugin.apply, "function");
});

type PluginStage = {
  readonly name?: string;
  readonly config: () => Promise<{ server: { fs: { allow: string[] } } }>;
  readonly configResolved: (config: { root: string; command?: string }) => void;
  readonly buildStart: () => Promise<void> | void;
  readonly resolveId: (
    this: { resolve?: (spec: string) => Promise<{ id: string }> },
    id: string,
    importer?: string,
  ) => string | null | Promise<string | null>;
  readonly load: (id: string) => string | null | Promise<string | null>;
};

test("plugin stages operate from a non-file ESM module URL using standard ESM and bundler resolution", async () => {
  const { mkdtemp, mkdir, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join, resolve } = await import("node:path");

  const httpsModuleUrl = "https://cdn.example.com/@spinjs/dev@0.3.0/dist/plugin/plugin.js";
  const blobModule = async <T>(entry: string): Promise<T> => {
    const built = await Bun.build({
      entrypoints: [resolve(import.meta.dir, entry)],
      target: "browser",
      format: "esm",
      define: { "import.meta.url": JSON.stringify(httpsModuleUrl) },
      external: ["node:*", "unplugin", "@spinjs/dev/api", "oxc-parser"],
    });
    assert.equal(built.success, true);
    const blobUrl = URL.createObjectURL(
      new Blob([await built.outputs[0]!.text()], { type: "text/javascript" }),
    );
    try {
      return (await import(blobUrl)) as T;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  };
  const mod = await blobModule<typeof PluginModule>("../../src/plugin/plugin.ts");
  const aliasesMod = await blobModule<typeof AliasesModule>(
    "../../src/plugin/workspace-aliases.ts",
  );

  const aliases = await aliasesMod.spinAliases();
  assert.deepEqual(aliases, []);

  const root = await mkdtemp(join(tmpdir(), "spin-esm-url-"));
  try {
    await mkdir(join(root, "spin/editorial"), { recursive: true });
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "demo-app", type: "module" }),
    );
    await writeFile(
      join(root, "spin/editorial/brand.json"),
      JSON.stringify({ name: "Editorial" }),
    );
    await writeFile(
      join(root, "spin/editorial/tokens.json"),
      JSON.stringify({ $extends: "editorial", modes: ["light", "dark"] }),
    );
    await writeFile(
      join(root, "src/index.html"),
      `<button><span data-icon></span></button>\n`,
    );
    await writeFile(
      join(root, "src/main.ts"),
      `import { icon } from "editorial-ui/icons";\nexport const glyph = icon("check");\n`,
    );

    const stages = mod.spin.vite({
      strictClasses: false,
      content: { filesystem: ["src/**/*.html", "src/**/*.ts"] },
    }) as unknown as PluginStage[];
    assert.equal(stages.length, 2);

    const componentsStage = stages.find((s) => s.name === "spin-components")!;
    const styleStage = stages.find((s) => s.name === "spin")!;

    const viteConfig = await styleStage.config();
    assert.equal(viteConfig.server.fs.allow[0], "/");

    styleStage.configResolved({ root, command: "build" });
    componentsStage.configResolved({ root });
    await styleStage.buildStart();

    const virtualCssId = await styleStage.resolveId.call({}, "editorial-ui/styles.css");
    const css = String(await styleStage.load(virtualCssId!));
    assert.equal(css.includes("--color-primary:"), true);
    assert.equal(css.includes("viewBox%3D%220%200%2024%2024%22"), true, "icon glyphs ride along, URL-encoded");

    const resolvedHtml = await componentsStage.resolveId.call(
      {
        resolve: async (spec: string) => ({
          id: `/virtual/pkg/${spec.slice("@spinjs/runtime/".length)}`,
        }),
      },
      "@spinjs/runtime/dialog/examples/basic.spin",
      join(root, "src/main.tsx"),
    );
    assert.equal(resolvedHtml, "/virtual/pkg/dialog/examples/basic.spin?spin-component");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
