import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rolldown } from "rolldown";
import { expandExtends, mergeThemeDocuments, type ThemeDocument } from "@spinjs/theme";
import { spinVent } from "../../src/plugin/vent.ts";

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

const ENTRY = `import "spin/styles.css";\nconsole.log("app");\n`;

function files(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "index.html": `<main class="gap-4 bg-primary">hi</main>`,
    "src/main.js": ENTRY,
    ...extra,
  };
}

const CONTENT = {
  filesystem: ["index.html", "src/**/*.{js,html}"],
  pipeline: { include: [/\.(js|html)($|\?)/] },
};

test("the stylesheet ids resolve to the virtual sheet", () => {
  const plugin = spinVent({ files: files(), themes: THEMES, content: CONTENT });
  assert.equal(plugin.resolveId("spin/styles.css", undefined), "/__uno.css");
  assert.equal(plugin.resolveId("spin.css", undefined), "/__uno.css");
  assert.equal(plugin.resolveId("uno.css", undefined), "/__uno.css");
  assert.equal(plugin.resolveId("../spin/styles.css", "/src/main.js"), "/__uno.css");
  assert.equal(plugin.resolveId("other.css", "/src/main.js"), null);
  assert.equal(plugin.resolveId("spin/styles.css", "\0virtual-entry"), "/__uno.css");
});

test("a rolldown build emits theme utilities and primitives", async () => {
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
            if (id.split("?")[0] === "/__uno.css") {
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
    assert.ok(sheet.includes(".gap-4"));
    assert.ok(sheet.includes(".bg-primary"));
    assert.ok(sheet.includes("[data-theme"));
    assert.ok(sheet.includes("button"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("shortcuts declared in spin/shortcuts.json expand", async () => {
  const plugin = spinVent({
    files: files({
      "index.html": `<div class="action-row">hi</div>`,
      "spin/shortcuts.json": JSON.stringify({ "action-row": "flex gap-4" }),
    }),
    themes: THEMES,
    content: CONTENT,
  });
  const css = await plugin.load("/__uno.css");
  assert.ok(typeof css === "string");
  assert.ok(css.includes(".action-row"));
});

test("an invalid shortcuts table refuses the build", async () => {
  const plugin = spinVent({
    files: files({ "spin/shortcuts.json": "{oops" }),
    themes: THEMES,
    content: CONTENT,
  });
  await assert.rejects(
    async () => plugin.load("/__uno.css"),
    /is invalid: expected \{"name": "classes"\}/,
  );
});

test("a styles entry manifest still emits its utilities", async () => {
  const plugin = spinVent({
    files: files({ "spin/styles.css": `@import "@spinjs/dev/utilities.css";\n` }),
    themes: THEMES,
    content: CONTENT,
  });
  const css = await plugin.load("/__uno.css");
  assert.ok(typeof css === "string");
  assert.ok(css.includes(".gap-4"));
});

test("an unknown manifest import refuses the build", async () => {
  const plugin = spinVent({
    files: files({ "spin/styles.css": `@import "./other.css";\n` }),
    themes: THEMES,
    content: CONTENT,
  });
  await assert.rejects(async () => plugin.load("/__uno.css"), /unsupported @import/);
});

test("rules outside the manifest refuse the build", async () => {
  const plugin = spinVent({
    files: files({
      "spin/styles.css": `@import "@spinjs/dev/utilities.css";\n.x { color: red; }\n`,
    }),
    themes: THEMES,
    content: CONTENT,
  });
  await assert.rejects(async () => plugin.load("/__uno.css"), /is the import manifest/);
});

test("strict violations fail the build naming the class", async () => {
  const plugin = spinVent({
    files: files({ "index.html": `<div class="not-a-real-class-xyz">hi</div>` }),
    themes: THEMES,
    content: CONTENT,
    strictClasses: true,
  });
  await assert.rejects(async () => plugin.load("/__uno.css"), /not-a-real-class-xyz/);
});

test("strict disabled stays silent on the same class", async () => {
  const plugin = spinVent({
    files: files({ "index.html": `<div class="not-a-real-class-xyz">hi</div>` }),
    themes: THEMES,
    content: CONTENT,
    strictClasses: false,
  });
  const css = await plugin.load("/__uno.css");
  assert.ok(typeof css === "string");
  assert.ok(css.includes("[data-theme"));
});

test("default emission is scoped to the snapshot", async () => {
  const plugin = spinVent({ files: files(), themes: THEMES, content: CONTENT });
  const css = (await plugin.load("/__uno.css")) as string;
  assert.ok(css.includes(".gap-4"));
  const wide = spinVent({ files: files(), themes: THEMES, content: CONTENT, safelist: true });
  const wideCss = (await wide.load("/__uno.css")) as string;
  assert.ok(
    css.length < wideCss.length,
    `scoped (${css.length}) should be smaller than safelisted (${wideCss.length})`,
  );
});

test("safelist: true emits catalog utilities absent from the snapshot", async () => {
  const plugin = spinVent({
    files: files(),
    themes: THEMES,
    content: CONTENT,
    safelist: true,
  });
  const css = (await plugin.load("/__uno.css")) as string;
  assert.ok(css.includes(".p-4"));
});

test("the default sheet stays within budget for minimal content", async () => {
  const plugin = spinVent({ files: files(), themes: THEMES, content: CONTENT });
  const css = (await plugin.load("/__uno.css")) as string;
  // A ceiling, not a target: tighten it as emission improves.
  assert.ok(css.length < 60_000, `sheet grew past budget: ${css.length} bytes`);
});
