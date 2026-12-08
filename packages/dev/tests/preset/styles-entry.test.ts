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
    if ((await stage.resolveId?.("uno.css")) != null) return stage;
  }
  return stages[0]!;
}

test("spin/styles.css imports decide shipped primitives, class mode, and opt-outs", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/reset.css";',
      '@import "@spinjs/dev/theme.css";',
      '@import "@spinjs/dev/primitives/class/button.css";',
      '@import "./primitives/callout.css";',
      '@import "@spinjs/dev/utilities.css";',
      "",
    ].join("\n"),
    "spin/primitives/callout.css":
      ".callout {\n  @apply bg-surface-raised border rounded-md p-4;\n}\n",
    "src/index.html":
      '<button class="button button-primary mt-4">Go</button><div class="callout">Note</div><badge>x</badge>\n',
  });

  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });

  const resolvedFromApp = await plugin.resolveId!("../spin/styles.css", `${root}/src/main.tsx`);
  deepStrictEqual(resolvedFromApp, "/__uno.css");

  const css = (await plugin.load!("/__uno.css")) as string;
  assert(css.includes("@layer reset, theme, primitives,"));
  assert(css.includes("@layer primitives{"));
  assert(css.includes("@layer utilities{"));
  const primSection = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(primSection.includes(".button{") && primSection.includes(".callout{"));
});

test("spin/styles.css rejects a local sheet that claims another primitive root", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/primitives/button.css";',
      '@import "./primitives/foo.css";',
      "",
    ].join("\n"),
    "spin/primitives/foo.css": "button {\n  @apply bg-primary;\n}\n",
    "src/index.html": "<button>Go</button>\n",
  });

  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });
  await assert.rejects(
    () => Promise.resolve(plugin.load!("/__uno.css")),
    /does not claim primitive root "foo"/,
  );
});

test("spin/styles.css refuses stylesheet imports outside its primitives directory", async () => {
  const root = await fixture({
    "spin/styles.css": '@import "../src/callout.css";',
    "src/callout.css": ".callout { color: var(--color-text); }",
  });
  const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
  plugin.configResolved?.({ root, command: "build" });
  await assert.rejects(
    () => Promise.resolve(plugin.load!("/__uno.css")),
    /unsupported @import "\.\.\/src\/callout\.css".*\.\/primitives\/\*\.css/,
  );
});

test("a primitive stylesheet cannot be symlinked outside its design system", async () => {
  const root = await fixture({
    "spin/styles.css": '@import "./primitives/callout.css";',
    "src/callout.css": ".callout { color: var(--color-text); }",
  });
  await mkdir(join(root, "spin/primitives"));
  await symlink(join(root, "src/callout.css"), join(root, "spin/primitives/callout.css"));
  const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
  plugin.configResolved?.({ root, command: "build" });
  await assert.rejects(
    () => Promise.resolve(plugin.load!("/__uno.css")),
    /spin\/primitives\/callout\.css.*must be stored in the primitive directory/,
  );
});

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
  await plugin.load!((await plugin.resolveId!("uno.css"))!);

  await assert.rejects(
    async () => plugin.load!(`${root}/src/hack.css`),
    /raw CSS file "src\/hack\.css" cannot be imported directly/,
  );
  deepStrictEqual(await plugin.load!(`${root}/src/legacy/vendor.css`), null);
});

test("spin primitive CLI and RPC expose copied and custom primitives", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/reset.css";',
      '@import "@spinjs/dev/theme.css";',
      '@import "@spinjs/dev/primitives.css";',
      '@import "./primitives/callout.css";',
      '@import "@spinjs/dev/utilities.css";',
      "",
    ].join("\n"),
    "spin/primitives/callout.css": ".callout {\n  @apply bg-surface-raised p-4;\n}\n",
  });

  const out: string[] = [];
  const err: string[] = [];
  const codeCopy = await run(
    ["primitive", "copy", "button", "--root", root, "--format", "json"],
    (l) => out.push(l),
    (l) => err.push(l),
  );
  deepStrictEqual(codeCopy, 0);
  deepStrictEqual(err, []);
  const copied = JSON.parse(out.join("\n")) as { file: string; stylesFile: string };
  deepStrictEqual(copied.file, "spin/primitives/button.css");

  setProjectRoot(root);
  const res = await rpcHandler.handle(
    new Request("http://local/rpc/components/list", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: { root } }),
    }),
    { prefix: "/rpc" },
  );
  const payload = JSON.parse((await res.response?.text()) ?? "{}") as {
    json: Array<{ kind: string; name: string; origin?: string; file?: string }>;
  };
  const listed = payload.json;
  const btn = listed.find((e) => e.kind === "css" && e.name === "button");
  const callout = listed.find((e) => e.kind === "css" && e.name === "callout");
  deepStrictEqual(btn?.origin, "copied");
  deepStrictEqual(btn?.file, "spin/primitives/button.css");
  deepStrictEqual(callout?.origin, "custom");
  deepStrictEqual(callout?.file, "spin/primitives/callout.css");
});

const IMPORTED_LAYERS = ["reset", "theme", "primitives", "default, alias: utilities"];

function layersOf(css: string): string[] {
  return [...css.matchAll(/\/\* layer: ([^*]+) \*\//g)]
    .map((match) => (match[1] as string).trim())
    .filter((layer) => IMPORTED_LAYERS.includes(layer));
}

test("omitting reset and theme imports omits their layers", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/primitives/button.css";',
      '@import "@spinjs/dev/utilities.css";',
      "",
    ].join("\n"),
    "src/index.html": '<button>Go</button><div class="mt-4">Body</div>\n',
  });
  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });

  const css = (await plugin.load!("/__uno.css")) as string;
  deepStrictEqual(layersOf(css), ["primitives", "default, alias: utilities"]);
  const primitives = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(primitives.includes(":is(button:where"), "the imported primitive still ships");
});

test("omitting the utilities import emits primitives and preflights only", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/reset.css";',
      '@import "@spinjs/dev/theme.css";',
      '@import "@spinjs/dev/primitives/button.css";',
      "",
    ].join("\n"),
    "src/index.html": "<button>Go</button>\n",
  });
  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });

  const css = (await plugin.load!("/__uno.css")) as string;
  deepStrictEqual(layersOf(css), ["reset", "theme", "primitives"]);
  const primitives = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(primitives.includes(":is(button:where"), "the imported primitive still ships");
});

test("project spin/primitives/*.css still emits when utilities.css is omitted", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/reset.css";',
      '@import "@spinjs/dev/theme.css";',
      '@import "@spinjs/dev/primitives.css";',
      '@import "./primitives/pager-dot.css";',
      "",
    ].join("\n"),
    "spin/primitives/pager-dot.css": [
      '.pager-dot[aria-current="true"] {',
      "  @apply w-4;",
      "}",
      "",
    ].join("\n"),
    "src/index.html": '<button class="pager-dot" aria-current="true">1</button>\n',
  });
  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });

  const css = (await plugin.load!("/__uno.css")) as string;
  deepStrictEqual(layersOf(css), ["reset", "theme", "primitives"]);
  const primitives = css.split("/* layer: primitives */")[1]?.split("/* layer:")[0] ?? "";
  assert(
    primitives.includes('.pager-dot[aria-current="true"]'),
    `project primitive selector missing from primitives layer:\n${primitives}`,
  );
  assert(
    /width:\s*var\(--spacing-4\)/.test(primitives),
    `project primitive @apply missing from primitives layer:\n${primitives}`,
  );
});

test("spin/styles.css rejects a barrel import mixed with per-primitive imports", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/styles.css": [
      '@import "@spinjs/dev/primitives.css";',
      '@import "@spinjs/dev/primitives/button.css";',
      "",
    ].join("\n"),
    "src/index.html": "<button>Go</button>\n",
  });
  const stages = spin.vite({
    content: { filesystem: [`${root}/src/**/*.html`] },
  }) as unknown as ViteOptions[];
  const plugin = await stylesheetStage(stages);
  plugin.configResolved?.({ root, command: "build" });

  await assert.rejects(
    () => Promise.resolve(plugin.load!("/__uno.css")),
    /spin\/styles\.css: a barrel primitives import cannot be combined with per-primitive imports/,
  );
});
