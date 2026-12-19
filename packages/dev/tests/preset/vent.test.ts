import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rolldown } from "rolldown";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { expandExtends, mergeThemeDocuments, type ThemeDocument } from "@spinjs/theme";
import { spinVent } from "../../src/plugin/vent.ts";

installNativeOxcParser();

/**
 * The sandbox entry, proved through a real bundler.
 *
 * Every test drives `spinVent()`'s own hooks — no `node:fs` on the
 * fixture side except the entry file Rolldown itself needs. What the
 * plugin reads arrives as the `files` map, the way `vent.config.ts`
 * passes the workspace snapshot.
 */

/** A merged theme the way the playground composes one: base plus facets. */
function theme(): ThemeDocument {
  return mergeThemeDocuments(expandExtends({ $extends: "minimal" }), {
    spacing: { $type: "dimension", 4: { $value: "1rem" } },
  });
}

const THEMES = { test: theme() };

const ENTRY = `import "test-ui/styles.css";\nconsole.log("app");\n`;

function files(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "index.html": `<main>hi</main>`,
    "src/main.js": ENTRY,
    "src/app.ts": 'import { ui } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ color: tokens.color.primary });\n',
    ...extra,
  };
}

const CONTENT = {
  filesystem: ["index.html", "src/**/*.{js,ts,html}"],
  pipeline: { include: [/\.(js|ts|html)($|\?)/] },
};

test("the stylesheet ids resolve to the virtual sheet", () => {
  const plugin = spinVent({ files: files(), themes: THEMES, content: CONTENT });
  assert.equal(plugin.resolveId("test-ui/styles.css", undefined), "/__spin.css");
  assert.equal(plugin.resolveId("uno.css", undefined), null);
  assert.equal(plugin.resolveId("../spin/styles.css", "/src/main.js"), "/__spin.css");
  assert.equal(plugin.resolveId("other.css", "/src/main.js"), null);
  assert.equal(plugin.resolveId("test-ui/styles.css", "\0virtual-entry"), "/__spin.css");
});

test("the icons module injects the brand default style", async () => {
  const plugin = spinVent({ files: files(), themes: THEMES, content: CONTENT });
  const loaded = await plugin.load("/__spin_icons.ts");
  assert.ok(String(loaded).includes(`style: "outline"`), "runtime icon() gets the compiler's default style");
});

test(".spin files resolve and compile from the snapshot", async () => {
  const plugin = spinVent({
    files: files({ "spin/components/widget.spin": `<p>hi</p>` }),
    themes: THEMES,
    content: CONTENT,
  });
  assert.equal(plugin.resolveId("./widget.spin", "/spin/components/main.ts"), "/spin/components/widget.spin");
  const loaded = await plugin.load("/spin/components/widget.spin");
  assert.equal(typeof loaded, "string");
  assert.ok(String(loaded).includes(`"spin-widget"`), "compiles to a define() for the tag");
});

test("the components virtual imports every snapshot .spin file", async () => {
  const plugin = spinVent({
    files: files({ "spin/components/widget.spin": `<p>hi</p>` }),
    themes: THEMES,
    content: CONTENT,
  });
  assert.equal(plugin.resolveId("test-ui/components", undefined), "/__spin_components.ts");
  assert.equal(await plugin.load("/__spin_components.ts"), `import "/spin/components/widget.spin";\n`);
});

test("a rolldown build registers snapshot .spin components", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-vent-"));
  try {
    await writeFile(join(dir, "main.js"), `import "test-ui/components";\nconsole.log("app");\n`);
    const bundle = await rolldown({
      input: join(dir, "main.js"),
      plugins: [
        spinVent({
          files: files({ "spin/components/widget.spin": `<p>hi</p>` }),
          themes: THEMES,
          content: CONTENT,
        }) as never,
      ],
    });
    const { output } = await bundle.generate({});
    assert.ok(output[0]!.code.includes("spin-widget"), "bundle registers the snapshot component");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a rolldown build emits the theme's variables", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-vent-"));
  try {
    await writeFile(join(dir, "main.js"), ENTRY);
    let sheet: string | undefined;
    const bundle = await rolldown({
      input: join(dir, "main.js"),
      plugins: [
        spinVent({ files: files(), themes: THEMES, content: CONTENT }),
        {
          name: "capture-sheet",
          transform(code, id) {
            if (id.split("?")[0] === "/__spin.css") {
              sheet = code;
              return { code: "export default null;", moduleType: "js" };
            }
            return null;
          },
        },
      ],
    });
    await bundle.generate({ format: "esm" });
    await bundle.close();
    assert.ok(sheet !== undefined);
    assert.ok(sheet.includes("[data-theme"));
    assert.ok(sheet.includes("--color-primary:"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});






test("strict violations fail the build naming the class", async () => {
  const plugin = spinVent({
    files: files({ "index.html": `<div class="not-a-real-class-xyz">hi</div>` }),
    themes: THEMES,
    content: CONTENT,
    strictClasses: true,
  });
  await assert.rejects(async () => plugin.load("/__spin.css"), /not-a-real-class-xyz/);
});

test("strict disabled stays silent on the same class", async () => {
  const plugin = spinVent({
    files: files({ "index.html": `<div class="not-a-real-class-xyz">hi</div>` }),
    themes: THEMES,
    content: CONTENT,
    strictClasses: false,
  });
  const css = await plugin.load("/__spin.css");
  assert.ok(typeof css === "string");
  assert.ok(css.includes("[data-theme"));
});



test("icons resolve through preloaded iconSets and emit mask CSS", async () => {
  const plugin = spinVent({
    files: files({
      "src/app.ts":
        'import { icon } from "test-ui/icons";\nexport const a = icon("check", { size: "sm" });\n',
    }),
    themes: THEMES,
    content: CONTENT,
    iconSets: {
      tabler: {
        prefix: "tabler",
        width: 24,
        height: 24,
        icons: { check: { body: '<path d="M5 12l5 5l10 -10" />' } },
      },
    },
  });
  assert.equal(plugin.resolveId("test-ui/icons", undefined), "/__spin_icons.ts");
  const mod = (await plugin.load("/__spin_icons.ts")) as string;
  assert.ok(mod.includes("baseIcon"), "icons module forwards to the runtime icon");
  const css = (await plugin.load("/__spin.css")) as string;
  assert.ok(css.includes(".ic-check-outline-sm"), `sheet carries the icon rule:\n${css.slice(0, 400)}`);
});

test("icons fetch only referenced glyphs on demand from iconApiBase and cache across rebuilds", async () => {
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      requests.push(`${url.pathname}${url.search}`);
      if (url.pathname === "/tabler.json") {
        return Response.json({
          prefix: "tabler",
          width: 24,
          height: 24,
          icons: { check: { body: '<path d="M5 12l5 5l10 -10" />' } },
        });
      }
      return new Response("not found", { status: 404 });
    },
  });
  try {
    const plugin = spinVent({
      files: files({
        "src/app.ts":
          'import { icon } from "test-ui/icons";\nexport const a = icon("check", { size: "sm" });\n',
      }),
      themes: THEMES,
      content: CONTENT,
      iconApiBase: server.url.origin,
    });
    const first = (await plugin.load("/__spin.css")) as string;
    const second = (await plugin.load("/__spin.css")) as string;
    assert.ok(first.includes(".ic-check-outline-sm"), "first load resolves glyph over HTTP");
    assert.ok(second.includes(".ic-check-outline-sm"), "second load keeps the cached glyph");
    assert.equal(requests.length, 1, `expected 1 cached icon request, got: ${requests.join(", ")}`);
    assert.equal(requests[0], "/tabler.json?icons=check,check-filled");
  } finally {
    await server.stop(true);
  }
});

test("design-system primitives in the snapshot join the primitives module", async () => {
  const source = 'export const callout = definePrimitive("callout", { base: { color: "red" } });\n';
  const plugin = spinVent({
    files: files({ "spin/primitives/callout.primitive.ts": source }),
    themes: THEMES,
    content: CONTENT,
  });
  assert.equal(
    plugin.resolveId("/spin/primitives/callout.primitive.ts", undefined),
    "/spin/primitives/callout.primitive.ts",
  );
  assert.equal(await plugin.load("/spin/primitives/callout.primitive.ts"), source);
  const mod = (await plugin.load("/__spin_primitives.ts")) as string;
  assert.ok(
    mod.includes('export { callout } from "/spin/primitives/callout.primitive.ts"'),
    `primitives module re-exports the DS file:\n${mod.slice(0, 400)}`,
  );
});

test("the default sheet stays within budget for minimal content", async () => {
  const plugin = spinVent({ files: files(), themes: THEMES, content: CONTENT });
  const css = (await plugin.load("/__spin.css")) as string;
  // A ceiling, not a target: tighten it as emission improves.
  assert.ok(css.length < 60_000, `sheet grew past budget: ${css.length} bytes`);
});
