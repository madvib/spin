import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { beforeAll, test } from "bun:test";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { build, createServer } from "vite";
import {
  clearOverlay,
  overlayDirty,
  setOverlay,
} from "@spinjs/server/project";
import { spin } from "./plugin.ts";
import { spinStylesheetStage } from "./stylesheet-stage.ts";
import type { SpinPluginOptions } from "./project-sources.ts";
import { createWorkbenchSnapshotStore } from "../workbench/snapshot.ts";

beforeAll(() => {
  clearOverlay();
});

test("apiBase configures the injected workbench launcher", async () => {
  const cases: { options: SpinPluginOptions; expected?: string }[] = [
    { options: {}, expected: "/__spin/workbench/workbench.js" },
    { options: { apiBase: "/custom" }, expected: "/custom/workbench/workbench.js" },
    { options: { studio: false } },
  ];
  for (const { options, expected } of cases) {
    const root = await mkdtemp(join(tmpdir(), "spin-api-base-"));
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html><body><div id="app"></div></body></html>',
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { minimal: { $extends: "minimal" } } };\n`,
    );
    const server = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite({ ...options })],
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
      deepStrictEqual(
        html.includes(expected ?? "/__spin/workbench/workbench.js"),
        expected !== undefined,
      );
    } finally {
      await server.close();
      await rm(root, { recursive: true, force: true });
    }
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
  await writeFile(
    join(root, "spin.ts"),
    `export default { themes: { minimal: { $extends: "minimal" } } };\n`,
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ studio: false })],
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
async function sheetFor(
  root: string,
  html: string,
  options: SpinPluginOptions & { themes?: Record<string, ThemeDocument> },
): Promise<string> {
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  if (options.themes !== undefined) {
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: ${JSON.stringify(options.themes)} };\n`,
    );
  }
  const brand = Object.keys(options.themes ?? {})[0] ?? "minimal";
  await writeFile(
    join(root, "src/main.ts"),
    `import "${brand}-ui/styles.css";\ndocument.body.innerHTML = ${JSON.stringify(html)};`,
  );
  const stageOptions = { ...options };
  delete stageOptions.themes;
  const stage = spinStylesheetStage({ strictClasses: false, ...stageOptions }) as unknown as {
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

test("the workbench store receives the published snapshot", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-workbench-store-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><script type="module" src="/src/main.ts"></script>',
    );
    await writeFile(
      join(root, "src/card.spin"),
      [
        `<script lang="ts">`,
        `import { ui } from "@spinjs/spinnaret/runtime";`,
        `import { tokens } from "minimal-ui/tokens";`,
        `</script>`,
        `<div class={ui({ color: tokens.color.primary })}></div>`,
        ``,
      ].join("\n"),
    );
    const store = createWorkbenchSnapshotStore();
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { minimal: { $extends: "minimal" } } };\n`,
    );
    const stage = spinStylesheetStage({
      strictClasses: false,
      inspection: store.inspection,
    }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      resolveId: (id: string) => Promise<string | null> | string | null;
      load: (id: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    const id = await stage.resolveId("minimal-ui/styles.css");
    assert.equal(id, "/__spin.css");
    await stage.load(id!);
    assert.equal(store.empty(), false, "generation published a snapshot");
    const asset = store.get("reads.json", new URLSearchParams({ file: "src/card.spin" }));
    assert.ok(asset, "the snapshot serves the component's reads");
    const read = (JSON.parse(asset.body) as { file: string; token: string; variable: string }[]).find(
      (entry) => entry.token === "color.primary",
    );
    assert.ok(read, "the ui() token call is published");
    assert.equal(read.file, "src/card.spin");
    assert.equal(read.variable, "--color-primary");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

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

async function twoTrackStage(
  root: string,
  command: string,
  options: SpinPluginOptions & { themes?: Record<string, ThemeDocument> },
) {
  if (options.themes !== undefined) {
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: ${JSON.stringify(options.themes)} };\n`,
    );
  }
  const stageOptions = { ...options };
  delete stageOptions.themes;
  const stage = spinStylesheetStage(stageOptions) as unknown as {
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
        await stage.resolveId("@spinjs/spin/primitives", hostFile);
      },
      /owned by your design system/,
      "host import of shipped primitives fails with guidance",
    );
    const dsFile = join(root, "spin", "primitives", "index.ts");
    assert.equal(
      await stage.resolveId("@spinjs/spin/primitives", dsFile),
      null,
      "DS-zone import of shipped primitives resolves normally",
    );
    await assert.rejects(
      async () => {
        await stage.resolveId("@spinjs/spin/machines", hostFile);
      },
      /Machine authoring is design-system work/,
      "host import of the machine factory fails with guidance",
    );
    assert.equal(
      await stage.resolveId(
        "@spinjs/spin/machines",
        join(root, "spin", "components", "widget.machine.ts"),
      ),
      null,
      "DS-zone machine authoring resolves normally",
    );
    assert.equal(
      await stage.resolveId(
        "@spinjs/spin/machines",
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
        await stage.resolveId("@spinjs/spin/primitives", join(root, "src", "app.ts"));
      },
      /owned by your design system/,
      "host files stay host files when a DS root is declared",
    );
    assert.equal(
      await stage.resolveId("@spinjs/spin/primitives", join(root, "ds", "index.ts")),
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
      'import { definePrimitive } from "@spinjs/spin";\nexport const callout = definePrimitive("callout", {});\n',
    );
    await writeFile(
      join(root, "src", "plain.ts"),
      'import { ui } from "@spinjs/spin";\nexport const paint = ui({ display: "block" });\n',
    );
    await writeFile(
      join(root, "src", "snippets.ts"),
      'export const sample = `import { definePrimitive } from "@spinjs/spin";`;\n',
    );
    await writeFile(
      join(root, "spin", "primitives", "callout.primitive.ts"),
      'import { definePrimitive } from "@spinjs/spin";\nexport const callout = definePrimitive("callout", {});\n',
    );
    const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
      vite: { configResolved: (config: { root: string; command: string }) => void };
      resolveId: (id: string, importer?: string) => Promise<string | null> | string | null;
    };
    stage.vite.configResolved({ root, command: "serve" });
    await assert.rejects(
      async () => {
        await stage.resolveId("@spinjs/spin", join(root, "src", "callout.ts"));
      },
      /Primitive authorship is design-system work/,
      "host authorship import fails with guidance",
    );
    assert.equal(
      await stage.resolveId("@spinjs/spin", join(root, "src", "plain.ts")),
      null,
      "host style-helper imports from the root resolve normally",
    );
    assert.equal(
      await stage.resolveId("@spinjs/spin", join(root, "src", "snippets.ts")),
      null,
      "imports quoted in template strings are not imports",
    );
    assert.equal(
      await stage.resolveId(
        "@spinjs/spin",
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
      await stage.resolveId("@spinjs/spin/primitives", dsFile),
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

async function packageStageWorkspace(): Promise<{ workspace: string; pkg: string; app: string }> {
  const workspace = await mkdtemp(join(import.meta.dir, ".tmp-stage-discovery-"));
  const pkg = join(workspace, "packages/orbit");
  const app = join(workspace, "apps/site");
  await mkdir(join(pkg, "spin/amber"), { recursive: true });
  await mkdir(join(pkg, "spin/zebra"), { recursive: true });
  await mkdir(join(pkg, "spin/components/notice"), { recursive: true });
  await mkdir(join(app, "src"), { recursive: true });
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*", "apps/*"] }),
  );
  await mkdir(join(workspace, "node_modules/@acme"), { recursive: true });
  await symlink(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
  await symlink(
    resolve(import.meta.dir, "../../../../node_modules/@spinjs"),
    join(workspace, "node_modules/@spinjs"),
    "dir",
  );
  await writeFile(
    join(pkg, "package.json"),
    JSON.stringify({
      name: "@acme/orbit",
      version: "0.1.0",
      type: "module",
      exports: {
        ".": { types: "./index.d.ts", default: "./index.js" },
        "./styles.css": "./spin/styles.css",
      },
    }),
  );
  await writeFile(
    join(pkg, "spin/amber/tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#0f766e" } } }),
  );
  await writeFile(
    join(pkg, "spin/zebra/tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#7c3aed" } } }),
  );
  await writeFile(join(pkg, "spin/styles.css"), "/* orbit styles */\n");
  await writeFile(
    join(pkg, "spin/components/notice/note.spin"),
    '<button type="button" class="p-4">Orbit note</button>\n',
  );
  await writeFile(
    join(pkg, "spin/manifest.gen.ts"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens } as const,
  specifierPrefix: "@acme/orbit",
  stylesFile: "./styles.css",
  componentsDirs: ["./components"] as const,
} as const;
`,
  );
  await writeFile(
    join(pkg, "spin/manifest.gen.js"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens },
  specifierPrefix: "@acme/orbit",
  stylesFile: "./styles.css",
  componentsDirs: ["./components"],
};
`,
  );
  await writeFile(
    join(pkg, "spin/index.ts"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(
    join(pkg, "index.js"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./spin/manifest.gen.js";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(
    join(app, "package.json"),
    JSON.stringify({ name: "@acme/site", private: true, type: "module" }),
  );
  await writeFile(
    join(app, "spin.ts"),
    `import designSystem from "@acme/orbit";

export default designSystem({
  brand: "zebra",
  utilities: ["layout", "spacing"],
  include: ["src/**"],
});
`,
  );
  await writeFile(
    join(app, "src/main.ts"),
    'import "@acme/orbit/styles.css";\nimport "@acme/orbit/tokens";\nimport "@acme/orbit/components";\n',
  );
  return { workspace, pkg, app };
}

function stageFor(root: string) {
  const stage = spinStylesheetStage({ strictClasses: false }) as unknown as {
    vite: { configResolved: (config: { root: string; command: string }) => void };
    buildStart: () => Promise<void> | void;
    resolveId: (id: string, importer?: string) => Promise<string | null> | string | null;
    load: (id: string) => Promise<string | null> | string | null;
  };
  stage.vite.configResolved({ root, command: "serve" });
  return stage;
}

test("a package design system build honors the consumer's selected brand and the package authoring root", async () => {
  const { workspace, pkg, app } = await packageStageWorkspace();
  try {
    const consumer = stageFor(app);
    await consumer.buildStart();
    const appImporter = join(app, "src/main.ts");
    deepStrictEqual(await consumer.resolveId("@acme/orbit/styles.css", appImporter), "/__spin.css");
    const selectedCss = (await consumer.load("/__spin.css")) as string;
    assert(selectedCss.includes("#7c3aed"), "selected zebra primary reaches the sheet");

    const tokensId = await consumer.resolveId("@acme/orbit/tokens", appImporter);
    deepStrictEqual(tokensId, "\0/__spin_tokens.ts");
    const tokensModule = (await consumer.load(tokensId!)) as string;
    assert(tokensModule.includes("primary"), "the selected brand token surface resolves");
    assert(
      tokensModule.includes("accent"),
      "the brand surface includes the inherited role",
    );

    await writeFile(
      join(app, "spin.ts"),
      `import designSystem from "@acme/orbit";

export default designSystem({
  brand: "*",
  utilities: ["layout", "spacing"],
  include: ["src/**"],
});
`,
    );
    const allBrands = stageFor(app);
    await allBrands.buildStart();
    const allCss = (await allBrands.load("/__spin.css")) as string;
    assert(allCss.includes("#0f766e"), "amber renders when the app chooses all brands");
    assert(allCss.includes("#7c3aed"), "zebra renders when the app chooses all brands");

    const author = stageFor(pkg);
    await author.buildStart();
    deepStrictEqual(await author.resolveId("@acme/orbit/styles.css", join(pkg, "spin/index.ts")), "/__spin.css");
    const authorCss = (await author.load("/__spin.css")) as string;
    assert(authorCss.includes("#0f766e"), "the package authoring root serves amber");
    assert(authorCss.includes("#7c3aed"), "the package authoring root serves zebra");
  } finally {
    await rm(workspace, { recursive: true, force: true });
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

test("a reachable managed face is acquired from the provider cache and served by the dev server", async () => {
  const fixturePath = resolve(
    import.meta.dir,
    "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
  );
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const providerRequests: string[] = [];
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      providerRequests.push(pathname);
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes, { headers: { "content-type": "font/woff2" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const root = await mkdtemp(join(tmpdir(), "spin-managed-font-dev-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-managed-font-cache-"));
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    await mkdir(join(root, "src"));
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><script type="module" src="/src/main.ts"></script>',
    );
    await writeFile(
      join(root, "src/main.ts"),
      'import "glassmorphic-ui/styles.css";\nimport { ui } from "@spinjs/spinnaret/runtime";\nexport const a = ui({ textStyle: "display" });\n',
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { glassmorphic: { $extends: "glassmorphic" } } };\n`,
    );
    const server = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [
        spin.vite({
          studio: false,
        }),
      ],
      server: { host: "127.0.0.1", port: 0 },
    });
    try {
      await server.listen();
      const address = server.httpServer?.address();
      assert(address && typeof address !== "string");
      const origin = `http://127.0.0.1:${address.port}`;
      await fetch(`${origin}/src/main.ts`);
      const moduleText = await (await fetch(`${origin}/__spin.css?direct`)).text();
      const cssLine = moduleText
        .split("\n")
        .find((line) => line.startsWith("const __vite__css = "));
      assert.ok(cssLine !== undefined, moduleText.slice(0, 400));
      const css = JSON.parse(cssLine.slice("const __vite__css = ".length)) as string;
      assert.match(css, /font-family:\s*"Space Grotesk";/);
      const urlMatch = /src: url\("([^"]*\/spin-fonts\/([0-9a-f]{64})\.woff2)"\) format\("woff2"\);/.exec(css);
      assert.ok(urlMatch !== null, css.slice(0, 800));
      assert.equal(
        urlMatch[1],
        "/spin-fonts/0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d.woff2",
      );
      const response = await fetch(`${origin}${urlMatch[1]}`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-type"), "font/woff2");
      assert.equal(response.headers.get("cache-control"), "public, max-age=31536000, immutable");
      assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixtureBytes);
      assert.deepEqual(providerRequests, ["/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2"]);
    } finally {
      await server.close();
    }
  } finally {
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    provider.stop(true);
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 30_000);

test("managed font URLs match emitted assets for relative, CDN, and custom assetsDir bases", async () => {
  const fixturePath = resolve(
    import.meta.dir,
    "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
  );
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const digest = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes, { headers: { "content-type": "font/woff2" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const root = await mkdtemp(join(tmpdir(), "spin-font-bases-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-bases-cache-"));
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  let appServer: ReturnType<typeof Bun.serve> | undefined;
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    const repo = resolve(import.meta.dir, "../../../..");
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html><body><h1 id="title">Hi</h1><script type="module" src="/src/main.ts"></script></body></html>',
    );
    await writeFile(
      join(root, "src/main.ts"),
      'import "glassmorphic-ui/styles.css";\nimport { ui } from "@spinjs/spin";\ndocument.getElementById("title")!.className = ui({ textStyle: "display" });\n',
    );
    appServer = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const pathname = new URL(request.url).pathname;
        if (!pathname.startsWith("/app/")) return new Response("not found", { status: 404 });
        const rel = pathname.slice("/app/".length) || "index.html";
        const file = Bun.file(join(root, "dist", rel));
        if (!(await file.exists())) return new Response("not found", { status: 404 });
        return new Response(file);
      },
    });
    const cases = [
      { name: "relative", base: "./", assetsDir: undefined, cssDoc: "http://127.0.0.1/app/" },
      { name: "cdn", base: "https://cdn.example/app/", assetsDir: undefined, cssDoc: "https://cdn.example/app/" },
      { name: "custom-assets", base: "./", assetsDir: "static", cssDoc: "http://127.0.0.1/app/" },
    ] as const;
    for (const entry of cases) {
      await writeFile(
        join(root, "spin.ts"),
        `export default { themes: { glassmorphic: { $extends: "glassmorphic" } } };\n`,
      );
      await build({
        root,
        configFile: false,
        logLevel: "silent",
        base: entry.base,
        plugins: [
          spin.vite({
            studio: false,
          }),
        ],
        build: {
          outDir: "dist",
          emptyOutDir: true,
          ...(entry.assetsDir === undefined ? {} : { assetsDir: entry.assetsDir }),
        },
      });
      const files: string[] = [];
      const walk = async (dir: string, rel = ""): Promise<void> => {
        for (const child of await readdir(dir, { withFileTypes: true })) {
          const next = `${rel}/${child.name}`;
          if (child.isDirectory()) await walk(join(dir, child.name), next);
          else files.push(next);
        }
      };
      await walk(join(root, "dist"));
      const cssFile = files.find((file) => file.endsWith(".css"));
      assert(cssFile !== undefined, `${entry.name} emits CSS`);
      const css = await readFile(join(root, "dist", cssFile.slice(1)), "utf8");
      const ref = /url\(\s*["']?([^"')]*spin-fonts\/[0-9a-f]{64}\.woff2)/.exec(css)?.[1];
      assert(ref !== undefined, `${entry.name} CSS names the font: ${css.slice(0, 200)}`);
      const cssUrl = new URL(`${entry.base === "./" ? "./" : ""}${cssFile.slice(1)}`, entry.cssDoc);
      if (entry.base.startsWith("/")) cssUrl.pathname = `${entry.base}${cssFile.slice(1)}`;
      const resolved = new URL(ref, cssUrl);
      const requestPath = resolved.pathname;
      assert(requestPath.startsWith("/app/"), `${entry.name} URL stays under base: ${resolved.href}`);
      const expectedRel = requestPath.slice("/app/".length);
      assert(files.includes(`/${expectedRel}`), `${entry.name} emits ${expectedRel}: ${files.join(",")}`);
      assert(
        expectedRel.includes("spin-fonts/") && (entry.assetsDir === undefined || expectedRel.startsWith(`${entry.assetsDir}/`)),
        `${entry.name} emits the font under the assets directory`,
      );
      const response: Response = await fetch(`http://127.0.0.1:${appServer.port}${requestPath}`);
      assert.equal(response.status, 200, `${entry.name} requests ${requestPath}`);
      assert.deepEqual(new Uint8Array(await response.arrayBuffer()), fixtureBytes);
      const emitted = new Uint8Array(await readFile(join(root, "dist", expectedRel)));
      assert.deepEqual(emitted, fixtureBytes);
      assert.equal(digest.length, 64);
    }
  } finally {
    appServer?.stop(true);
    provider.stop(true);
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 60_000);
