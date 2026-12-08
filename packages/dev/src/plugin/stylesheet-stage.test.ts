import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { createServer } from "vite";
import { spin } from "./plugin.ts";
import { spinStylesheetStage } from "./stylesheet-stage.ts";
import type { SpinPluginOptions } from "./project-sources.ts";

test("apiBase configures both the launcher and the mounted Studio app", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-api-base-"));
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html><body><div id="app"></div></body></html>',
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [
      spin.vite({
        apiBase: "/custom",
        themes: { minimal: designLanguages.minimal },
      }),
    ],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    if (address === null || address === undefined || typeof address === "string") {
      throw new Error("Vite did not bind a TCP port");
    }
    const origin = `http://127.0.0.1:${address.port}`;
    const html = await (await fetch(origin)).text();
    deepStrictEqual(html.includes("/custom/overlay.js"), true);
    deepStrictEqual(html.includes('spinOverlay("/custom/rpc"'), true);
    const overlay = await fetch(`${origin}/custom/overlay.js`);
    deepStrictEqual(overlay.status, 200);
    deepStrictEqual(overlay.headers.get("content-type"), "text/javascript");
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("selected custom primitives emit even when their root is runtime-authored", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-primitive-runtime-root-"));
  await mkdir(join(root, "spin", "primitives"), { recursive: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html><head><script type="module" src="/src/main.ts"></script></head><body></body></html>',
  );
  await writeFile(join(root, "src", "main.ts"), 'import "spin/styles.css";\n');
  await writeFile(join(root, "spin", "styles.css"), '@import "./primitives/tiptap.css";\n');
  await writeFile(
    join(root, "spin", "primitives", "tiptap.css"),
    ".tiptap { color: var(--color-text); }\n",
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ themes: { minimal: designLanguages.minimal } })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    if (address === null || address === undefined || typeof address === "string") {
      throw new Error("Vite did not bind a TCP port");
    }
    const css = await (await fetch(`http://127.0.0.1:${address.port}/__uno.css?direct`)).text();
    assert(css.includes(".tiptap"), `the selected primitive is missing:\n${css}`);
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("local primitive sheets must own a primitive root", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-primitive-root-"));
  await mkdir(join(root, "spin", "primitives"), { recursive: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html><head><script type="module" src="/src/main.ts"></script></head><body></body></html>',
  );
  await writeFile(join(root, "src", "main.ts"), 'import "spin/styles.css";\n');
  await writeFile(join(root, "spin", "styles.css"), '@import "./primitives/app.css";\n');
  await writeFile(
    join(root, "spin", "primitives", "app.css"),
    "::selection { color: var(--color-on-primary); }\n",
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ themes: { minimal: designLanguages.minimal } })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await assert.rejects(
      () => server.ssrLoadModule("/src/main.ts"),
      /does not claim primitive root "app"/,
    );
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("the default Vite scan refreshes utilities after a source edit", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-source-edit-"));
  const entry = join(root, "src/main.ts");
  await mkdir(join(root, "src"));
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  await writeFile(entry, 'import "spin/styles.css";\ndocument.body.innerHTML = \'<main class="w-[137px]">Hello</main>\';');
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ studio: false, safelist: false })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    assert(address && typeof address !== "string");
    const origin = `http://127.0.0.1:${address.port}`;
    await fetch(`${origin}/src/main.ts`);
    const readCss = async () => (await fetch(`${origin}/__uno.css?direct`)).text();
    assert.match(await readCss(), /width:\s*137px/);
    await writeFile(entry, 'import "spin/styles.css";\ndocument.body.innerHTML = \'<main class="w-[173px]">Hello</main>\';');
    let css = "";
    for (let attempt = 0; attempt < 25; attempt++) {
      css = await readCss();
      if (/width:\s*173px/.test(css)) break;
      await Bun.sleep(100);
    }
    assert(/width:\s*173px/.test(css), "the stylesheet still lacks the edited 173px width");
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
}, 15_000);

/** A brand with one probe token no fixture content ever names. */
function probeThemes(): Record<string, ThemeDocument> {
  const doc = JSON.parse(JSON.stringify(designLanguages.minimal)) as Record<
    string,
    Record<string, unknown>
  >;
  (doc.color as Record<string, unknown>)["halide-probe"] = { $value: "#0dd1ec" };
  return { halide: doc } as unknown as Record<string, ThemeDocument>;
}

/**
 * The virtual sheet for controlled content, without a dev server.
 *
 * These tests assert emission, not class discipline, so the strict gate
 * stays off: the toolchain's own scanned sources would otherwise be
 * judged by one fixture's vocabulary.
 */
async function sheetFor(
  root: string,
  html: string,
  options: SpinPluginOptions,
): Promise<string> {
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  await writeFile(
    join(root, "src/main.ts"),
    `import "spin/styles.css";\ndocument.body.innerHTML = ${JSON.stringify(html)};`,
  );
  const stage = spinStylesheetStage({ strictClasses: false, ...options }) as unknown as {
    vite: { configResolved: (config: { root: string; command: string }) => void };
    resolveId: (id: string) => Promise<string | null> | string | null;
    load: (id: string) => Promise<string | null> | string | null;
  };
  stage.vite.configResolved({ root, command: "build" });
  const id = await stage.resolveId("uno.css");
  assert.equal(id, "/__uno.css");
  const css = await stage.load(id!);
  assert.equal(typeof css, "string");
  return css as string;
}

test("default emission is scoped to scanned content", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-emission-scoped-"));
  try {
    const html = '<main class="w-[137px]">Hello</main>';
    const scoped = await sheetFor(root, html, { themes: probeThemes() });
    assert.match(scoped, /width:\s*137px/);
    const catalog = await sheetFor(root, html, { themes: probeThemes(), safelist: true });
    assert.ok(
      scoped.length < catalog.length,
      `scoped (${scoped.length}) should be smaller than safelisted (${catalog.length})`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("safelist: true emits catalog utilities absent from content", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-emission-safelist-"));
  try {
    const css = await sheetFor(root, '<main class="w-[137px]">Hello</main>', {
      themes: probeThemes(),
      safelist: true,
    });
    assert.match(css, /\.text-halide-probe\b/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("gallery mode emits toolchain examples and catalog glyphs", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-emission-examples-"));
  try {
    const html = '<main class="w-[137px]">Hello</main>';
    const gallery = await sheetFor(root, html, { themes: probeThemes(), examples: true });
    assert.ok(
      gallery.includes("i-lucide-keyboard"),
      "the taxonomy glyph rule emits with examples: true",
    );
    assert.match(gallery, /\.i-lucide-compass\b/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the default sheet stays within budget for minimal content", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-emission-budget-"));
  try {
    const css = await sheetFor(root, '<main class="w-[137px]">Hello</main>', {
      themes: probeThemes(),
    });
    assert.ok(css.length < 65_000, `sheet grew past budget: ${css.length} bytes`);
    const icons = new Set(css.match(/\.i-[a-z0-9-]+/g) ?? []).size;
    assert.ok(icons < 10, `icon rules grew past budget: ${icons}`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

async function twoTrackStage(root: string, command: string, options: SpinPluginOptions) {
  const stage = spinStylesheetStage(options) as unknown as {
    vite: { configResolved: (config: { root: string; command: string }) => void };
    resolveId: (id: string) => Promise<string | null> | string | null;
    load: (id: string) => Promise<string | null> | string | null;
  };
  stage.vite.configResolved({ root, command });
  const id = await stage.resolveId("uno.css");
  assert.equal(id, "/__uno.css");
  return stage;
}

test("two-track sheet carries preset classes and typed calls", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-two-track-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "index.html"), '<!doctype html><main class="flex">x</main>');
    await writeFile(
      join(root, "src/calls.ts"),
      'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "block" });\n',
    );
    const stage = await twoTrackStage(root, "build", {
      themes: { minimal: designLanguages.minimal },
      strictClasses: true,
    });
    const css = (await stage.load("/__uno.css")) as string;
    assert.match(css, /\.flex\{display:flex;?\}/, "preset track emits");
    assert.match(css, /\.u-display_block\{display:block\}/, "recipes track emits");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("track selects one sheet half", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-track-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "index.html"), '<!doctype html><main class="flex">x</main>');
    await writeFile(
      join(root, "src/calls.ts"),
      'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "block" });\n',
    );
    const themes = { minimal: designLanguages.minimal };
    const onlyRecipes = await twoTrackStage(root, "build", { themes, track: "recipes" });
    const recipesCss = (await onlyRecipes.load("/__uno.css")) as string;
    assert.match(recipesCss, /\.u-display_block\{display:block\}/, "recipes emits");
    assert.doesNotMatch(recipesCss, /\.flex\{display:flex;?\}/, "preset dropped");
    const onlyPreset = await twoTrackStage(root, "build", { themes, track: "preset" });
    const presetCss = (await onlyPreset.load("/__uno.css")) as string;
    assert.match(presetCss, /\.flex\{display:flex;?\}/, "preset emits");
    assert.doesNotMatch(presetCss, /\.u-display_block\{display:block\}/, "recipes dropped");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("recipes diagnostics throw in builds", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-two-track-diag-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "src/calls.ts"),
      'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "bogus" });\n',
    );
    const stage = await twoTrackStage(root, "build", {
      themes: { minimal: designLanguages.minimal },
      strictClasses: true,
    });
    await assert.rejects(async () => await stage.load("/__uno.css"), /recipes: 1 problem/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("recipes diagnostics warn in dev", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-two-track-warn-"));
  const warn = console.warn;
  let warned = "";
  console.warn = (message?: unknown) => {
    warned += String(message);
  };
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "src/calls.ts"),
      'import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "bogus" });\n',
    );
    const stage = await twoTrackStage(root, "serve", {
      themes: { minimal: designLanguages.minimal },
    });
    const css = (await stage.load("/__uno.css")) as string;
    assert.equal(typeof css, "string");
    assert.ok(warned.includes("recipes: 1 problem"), "dev warns");
  } finally {
    console.warn = warn;
    await rm(root, { recursive: true, force: true });
  }
});

test("brand tokens resolve added paths, persist editor types, and regenerate", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-brand-tokens-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "spin", "acme", "tokens.json"),
      JSON.stringify({
        $extends: "minimal",
        brand: {
          signature: { $type: "color", $value: "#b02a1e" },
        },
      }),
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      buildStart: () => Promise<void> | void;
      watchChange: (id: string) => void;
      resolveId: (id: string) => Promise<string | null> | string | null;
      load: (id: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await stage.buildStart();
    const id = await stage.resolveId("spin/tokens");
    assert.equal(id, "\0/__spin_tokens.ts");
    const js = await stage.load(id!);
    assert.equal(typeof js, "string");
    assert.ok((js as string).includes("signature"), "module carries the added path");
    const { readFile } = await import("node:fs/promises");
    const dts = await readFile(join(root, "spin", "tokens.d.ts"), "utf8");
    assert.ok(dts.includes('declare module "spin/tokens"'), "editors get a module");
    assert.ok(dts.includes("signature"), "types carry the added path");
    await writeFile(
      join(root, "spin", "acme", "tokens.json"),
      JSON.stringify({
        $extends: "minimal",
        brand: {
          signature: { $type: "color", $value: "#b02a1e" },
          mascot: { $type: "color", $value: "#006974" },
        },
      }),
    );
    stage.watchChange(join(root, "spin", "acme", "tokens.json"));
    await new Promise((resolve) => setTimeout(resolve, 500));
    const js2 = await stage.load(id!);
    assert.ok((js2 as string).includes("mascot"), "an edit regenerates the module");
    const dts2 = await readFile(join(root, "spin", "tokens.d.ts"), "utf8");
    assert.ok(dts2.includes("mascot"), "an edit regenerates the types");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
