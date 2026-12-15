import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { createServer } from "vite";
import {
  clearOverlay,
  overlayDirty,
  setOverlay,
} from "@spinjs/server/project";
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

test("the default Vite scan refreshes utilities after a source edit", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-source-edit-"));
  const entry = join(root, "src/main.ts");
  await mkdir(join(root, "src"));
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  await writeFile(
    entry,
    'import "minimal-ui/styles.css";\nimport { rem, ui } from "@spinjs/spinnaret/runtime";\nexport const w = ui({ width: rem(8.5625) });',
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ studio: false, themes: { minimal: designLanguages.minimal } })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    assert(address && typeof address !== "string");
    const origin = `http://127.0.0.1:${address.port}`;
    await fetch(`${origin}/src/main.ts`);
    const readCss = async () => (await fetch(`${origin}/__spin.css?direct`)).text();
    assert.match(await readCss(), /width:\s*8.5625rem/);
    await writeFile(
      entry,
      'import "minimal-ui/styles.css";\nimport { rem, ui } from "@spinjs/spinnaret/runtime";\nexport const w = ui({ width: rem(10.8125) });',
    );
    let css = "";
    for (let attempt = 0; attempt < 25; attempt++) {
      css = await readCss();
      if (/width:\s*10.8125rem/.test(css)) break;
      await Bun.sleep(100);
    }
    assert(/width:\s*10.8125rem/.test(css), "the stylesheet still lacks the edited width");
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
async function sheetFor(root: string, html: string, options: SpinPluginOptions): Promise<string> {
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  const brand = Object.keys(options.themes ?? {})[0] ?? "minimal";
  await writeFile(
    join(root, "src/main.ts"),
    `import "${brand}-ui/styles.css";\ndocument.body.innerHTML = ${JSON.stringify(html)};`,
  );
  const stage = spinStylesheetStage({ strictClasses: false, ...options }) as unknown as {
    vite: { configResolved: (config: { root: string; command: string }) => void };
    resolveId: (id: string) => Promise<string | null> | string | null;
    load: (id: string) => Promise<string | null> | string | null;
  };
  stage.vite.configResolved({ root, command: "build" });
  const id = await stage.resolveId(`${brand}-ui/styles.css`);
  assert.equal(id, "/__spin.css");
  const css = await stage.load(id!);
  assert.equal(typeof css, "string");
  return css as string;
}

test("an overlay edit lands in the generated sheet without touching disk notes", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-emission-overlay-"));
  try {
    const themes = probeThemes();
    const before = await sheetFor(root, "<main>Hello</main>", { themes });
    assert.match(before, /--color-primary:\s*#1c62c2/i, "the disk sheet carries the disk value");

    const edited = JSON.parse(JSON.stringify(themes.halide)) as Record<
      string,
      Record<string, unknown>
    >;
    ((edited.color as Record<string, Record<string, unknown>>).primary!).$value = "#b91c1c";
    setOverlay({ halide: edited as unknown as ThemeDocument });

    const after = await sheetFor(root, "<main>Hello</main>", { themes });
    assert.match(after, /--color-primary:\s*#b91c1c/i, "the sheet ignores the overlay edit");
    assert.deepEqual(overlayDirty(), ["halide"], "generating filed the edit as the disk document");
  } finally {
    clearOverlay();
    await rm(root, { recursive: true, force: true });
  }
});

test("gallery mode emits toolchain examples and catalog glyphs", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-emission-examples-"));
  try {
    const html = "<main>Hello</main>";
    const gallery = await sheetFor(root, html, { themes: probeThemes(), examples: true });
    assert.match(
      gallery,
      /\.ic-[a-z0-9-]+-outline-(sm|md|lg)\b/,
      "a fixture icon() call emits with examples: true",
    );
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
  const brand = Object.keys(options.themes ?? {})[0] ?? "minimal";
  const id = await stage.resolveId(`${brand}-ui/styles.css`);
  assert.equal(id, "/__spin.css");
  return stage;
}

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
    await assert.rejects(async () => await stage.load("/__spin.css"), /recipes: 1 problem/);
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
    const css = (await stage.load("/__spin.css")) as string;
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
    const id = await stage.resolveId("acme-ui/tokens");
    assert.equal(id, "\0/__spin_tokens.ts");
    const js = await stage.load(id!);
    assert.equal(typeof js, "string");
    assert.ok((js as string).includes("signature"), "module carries the added path");
    const { readFile } = await import("node:fs/promises");
    const dts = await readFile(join(root, "spin", "tokens.d.ts"), "utf8");
    assert.ok(dts.includes('declare module "acme-ui/tokens"'), "editors get a module");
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

test("zone guard: host files cannot import shipped primitives directly", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-zone-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, "spin", "primitives"), { recursive: true });
    await mkdir(join(root, "spin", "components"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      resolveId: (id: string, importer?: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    const hostFile = join(root, "src", "app.ts");
    await assert.rejects(
      async () => {
        await stage.resolveId("@spinjs/runtime/primitives", hostFile);
      },
      /owned by your design system/,
      "host import of shipped primitives fails with guidance",
    );
    const dsFile = join(root, "spin", "primitives", "index.ts");
    assert.equal(
      await stage.resolveId("@spinjs/runtime/primitives", dsFile),
      null,
      "DS-zone import of shipped primitives resolves normally",
    );
    await assert.rejects(
      async () => {
        await stage.resolveId("@spinjs/runtime/fsm", hostFile);
      },
      /Machine authoring is design-system work/,
      "host import of the machine factory fails with guidance",
    );
    assert.equal(
      await stage.resolveId(
        "@spinjs/runtime/fsm",
        join(root, "spin", "components", "widget.machine.ts"),
      ),
      null,
      "DS-zone machine authoring resolves normally",
    );
    assert.equal(
      await stage.resolveId(
        "@spinjs/runtime/fsm",
        join(root, "lib", "components", "widget.machine.ts"),
      ),
      null,
      "app component authoring is DS zone for machines",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("zone guard: a declared DS root does not exempt host files", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-zone-dsroot-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, "ds"), { recursive: true });
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "spin.ts"),
      `export default {
  themes: {
    acme: {
      $extends: "minimal",
      brand: { signature: { $type: "color", $value: "#b02a1e" } },
    },
  },
  brand: "acme",
  dsRoot: ${JSON.stringify(join(root, "ds"))},
};
`,
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      buildStart: () => Promise<void> | void;
      resolveId: (id: string, importer?: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await stage.buildStart();
    await assert.rejects(
      async () => {
        await stage.resolveId("@spinjs/runtime/primitives", join(root, "src", "app.ts"));
      },
      /owned by your design system/,
      "host files stay host files when a DS root is declared",
    );
    assert.equal(
      await stage.resolveId("@spinjs/runtime/primitives", join(root, "ds", "index.ts")),
      null,
      "files inside the declared DS root are DS zone",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("zone guard: primitive authorship from the runtime root is DS-only", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-zone-authorship-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, "spin", "primitives"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "src", "callout.ts"),
      'import { definePrimitive } from "@spinjs/runtime";\nexport const callout = definePrimitive("callout", {});\n',
    );
    await writeFile(
      join(root, "src", "plain.ts"),
      'import { ui } from "@spinjs/runtime";\nexport const paint = ui({ display: "block" });\n',
    );
    await writeFile(
      join(root, "src", "snippets.ts"),
      'export const sample = `import { definePrimitive } from "@spinjs/runtime";`;\n',
    );
    await writeFile(
      join(root, "spin", "primitives", "callout.primitive.ts"),
      'import { definePrimitive } from "@spinjs/runtime";\nexport const callout = definePrimitive("callout", {});\n',
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      resolveId: (id: string, importer?: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await assert.rejects(
      async () => {
        await stage.resolveId("@spinjs/runtime", join(root, "src", "callout.ts"));
      },
      /Primitive authorship is design-system work/,
      "host authorship import fails with guidance",
    );
    assert.equal(
      await stage.resolveId("@spinjs/runtime", join(root, "src", "plain.ts")),
      null,
      "host style-helper imports from the root resolve normally",
    );
    assert.equal(
      await stage.resolveId("@spinjs/runtime", join(root, "src", "snippets.ts")),
      null,
      "imports quoted in template strings are not imports",
    );
    assert.equal(
      await stage.resolveId(
        "@spinjs/runtime",
        join(root, "spin", "primitives", "callout.primitive.ts"),
      ),
      null,
      "DS-zone authorship imports resolve normally",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a dsRoot at the spin dir still finds brand icon maps", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-icons-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "spin", "acme", "tokens.json"),
      JSON.stringify({ $extends: "minimal" }),
    );
    await writeFile(
      join(root, "spin", "acme", "icons.json"),
      JSON.stringify({ icons: { bell: "bell" } }),
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default {
  themes: { acme: { $extends: "minimal" } },
  brand: "acme",
  dsRoot: "spin",
};
`,
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      buildStart: () => Promise<void> | void;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await stage.buildStart();
    const { readFile } = await import("node:fs/promises");
    const dts = await readFile(join(root, "spin", "icons.d.ts"), "utf8");
    assert.ok(dts.includes('"bell"'), "brand icon names reach the generated module");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a dsRoot at a package root finds brand icon maps under its spin dir", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-pkg-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, "ds", "spin", "acme"), { recursive: true });
    await writeFile(join(root, "index.html"), "<!doctype html><main></main>");
    await writeFile(
      join(root, "ds", "spin", "acme", "tokens.json"),
      JSON.stringify({ $extends: "minimal" }),
    );
    await writeFile(
      join(root, "ds", "spin", "acme", "icons.json"),
      JSON.stringify({ icons: { bell: "bell" } }),
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default {
  themes: { acme: { $extends: "minimal" } },
  brand: "acme",
  dsRoot: "ds",
};
`,
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      buildStart: () => Promise<void> | void;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await stage.buildStart();
    const { readFile } = await import("node:fs/promises");
    const dts = await readFile(join(root, "ds", "spin", "icons.d.ts"), "utf8");
    assert.ok(dts.includes('"bell"'), "package DS icon names reach the generated module");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a declared specifierPrefix resolves the generated modules and types", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-prefix-"));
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
    await writeFile(
      join(root, "spin.ts"),
      `export default {
  themes: {
    acme: {
      $extends: "minimal",
      brand: { signature: { $type: "color", $value: "#b02a1e" } },
    },
  },
  brand: "acme",
  specifierPrefix: "@acme/ds",
};
`,
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      buildStart: () => Promise<void> | void;
      resolveId: (id: string) => Promise<string | null> | string | null;
      load: (id: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await stage.buildStart();
    const prefixed = await stage.resolveId("@acme/ds/tokens");
    assert.equal(prefixed, "\0/__spin_tokens.ts", "the prefixed spelling resolves");
    assert.equal(await stage.resolveId("@acme/ds/icons"), "\0/__spin_icons.ts");
    assert.equal(await stage.resolveId("@acme/ds/primitives"), "\0/__spin_primitives.ts");
    assert.ok(String(await stage.resolveId("@acme/ds/styles.css")).includes("__spin.css"));
    const js = await stage.load(prefixed!);
    assert.ok(String(js).includes("signature"), "prefixed module carries the token");
    const { readFile } = await import("node:fs/promises");
    const dts = await readFile(join(root, "spin", "tokens.d.ts"), "utf8");
    assert.ok(dts.includes('declare module "@acme/ds/tokens"'), "editors get the prefixed module");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ds and host zones cannot import base tokens; ds may import shipped primitives", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-ds-zone-guard-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await mkdir(join(root, "spin", "primitives"), { recursive: true });
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "tokens.json"),
      JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { acme: { $extends: "minimal" } }, brand: "acme" };\n`,
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      buildStart: () => Promise<void> | void;
      resolveId: (
        id: string,
        importer?: string,
      ) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await stage.buildStart();
    const dsFile = join(root, "spin/primitives/callout.primitive.ts");
    const hostFile = join(root, "src/main.ts");
    await assert.rejects(
      async () => await stage.resolveId("@spinjs/theme/tokens", dsFile),
      /acme-ui\/tokens/,
      "ds zone base tokens name the brand remedy",
    );
    await assert.rejects(
      async () => await stage.resolveId("@spinjs/theme/tokens", hostFile),
      /acme-ui\/tokens/,
      "host zone base tokens name the brand remedy",
    );
    deepStrictEqual(
      await stage.resolveId("@spinjs/runtime/primitives", dsFile),
      null,
      "ds zone may import shipped primitives (the republishing point)",
    );
    deepStrictEqual(
      await stage.resolveId("@spinjs/theme/tokens", join(root, "node_modules/kit/src/mark.tsx")),
      null,
      "outside-zone importers are untouched",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("mergePackageExports adds missing subpaths and preserves existing ones", async () => {
  const { mergePackageExports } = await import("./stylesheet-stage.ts");
  const manifest = `${JSON.stringify({ name: "@scope/ds", exports: { ".": "./src/spin.ts", "./tokens": "./elsewhere.ts" } }, null, 2)}\n`;
  const merged = mergePackageExports(manifest, {
    "./tokens": "./src/tokens.ts",
    "./icons": "./src/icons.ts",
  });
  const parsed = JSON.parse(merged) as { exports: Record<string, string> };
  assert.equal(parsed.exports["./tokens"], "./elsewhere.ts", "existing entry wins");
  assert.equal(parsed.exports["./icons"], "./src/icons.ts", "missing entry added");
  assert.equal(parsed.exports["."], "./src/spin.ts");
  assert.equal(
    mergePackageExports(manifest, { "./tokens": "./src/tokens.ts" }),
    manifest,
    "no missing entries: byte-identical",
  );
  assert.equal(mergePackageExports("{oops", { "./tokens": "./src/tokens.ts" }), "{oops");
  const moved = mergePackageExports(manifest, { "./tokens": "./src/tokens.js" });
  assert.equal(
    (JSON.parse(moved) as { exports: Record<string, string> }).exports["./tokens"],
    "./elsewhere.ts",
    "different stem is a user entry, not overwritten",
  );
  const ownTs = `${JSON.stringify({ name: "@scope/ds", exports: { "./tokens": "./src/tokens.ts" } }, null, 2)}\n`;
  const ownMoved = mergePackageExports(ownTs, { "./tokens": "./src/tokens.js" });
  assert.equal(
    (JSON.parse(ownMoved) as { exports: Record<string, string> }).exports["./tokens"],
    "./src/tokens.js",
    "same-stem entry follows the writer to .js",
  );
});
