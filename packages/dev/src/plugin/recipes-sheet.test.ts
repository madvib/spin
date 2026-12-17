import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { compileRecipesSheet, spinToJs, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache, type TokenRead } from "@spinjs/spinnaret";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";

installNativeOxcParser();

const themes = { minimal: designLanguages.minimal };

test("two parts sharing a utility keep their own origins and composite token reads", () => {
  const component = [
    `<script lang="ts">`,
    `import { ui, outset } from "@spinjs/spinnaret/runtime";`,
    `import { tokens } from "minimal-ui/tokens";`,
    `</script>`,
    `<button {...menu.Trigger({`,
    `  open: ui({ borderColor: tokens.color.border_strong }),`,
    `  focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })`,
    `})}></button>`,
    `<div {...menu.Content({ base: ui({ borderColor: tokens.color.border_strong }) })}></div>`,
  ].join("\n");
  const input = {
    files: { "menu.spin": component }, themes, emitReset: false,
    specifierPrefix: "minimal-ui", cache: createProjectCache(),
  };
  const sheet = compileRecipesSheet(input);
  assert.match(sheet.css, /border-color:\s*var\(--color-border-strong\)/);
  for (const files of [input.files, input.files, { "menu.spin": `\n${component}` }]) {
    const reads: TokenRead[] = [];
    compileRecipesSheet({ ...input, files, onTokenRead: (read) => reads.push(read) });
    const first = files === input.files ? 6 : 7;
    const locations = reads.filter((read) => read.token === "color.border-strong")
      .map((read) => `${read.file}:${read.line} ${read.binding}.${read.part}.${read.branch} ${read.property}`);
    deepStrictEqual(locations, [
      `menu.spin:${first} menu.Trigger.open border-color`,
      `menu.spin:${first + 1} menu.Trigger.focused box-shadow`,
      `menu.spin:${first + 3} menu.Content.base border-color`,
    ]);
  }
});

test("typed calls compile to utilities and primitives", () => {
  const out = compileRecipesSheet({
    files: {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nimport { badge } from "@spinjs/spinnaret/runtime";\nexport const a = ui({ display: "flex" });\nexport const b = badge({ tone: "primary" });\n`,
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), "utility emits");
  assert.ok(out.css.includes(".badge--tone-primary{"), "primitive emits");
});

test("Vue SFC template and script calls compile into the sheet", () => {
  const out = compileRecipesSheet({
    files: {
      "src/App.vue": `<script setup>\nimport { ui } from "@spinjs/spinnaret";\nconst fromScript = ui({ position: "absolute" });\n</script>\n\n<template>\n  <div :class="ui({ display: 'flex' })" :style="fromScript">x</div>\n</template>\n`,
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), "template binding emits");
  assert.ok(out.css.includes("position:absolute"), "script call emits");
});

test("Svelte template calls compile into the sheet", () => {
  const out = compileRecipesSheet({
    files: {
      "src/App.svelte": `<script>\nimport { ui } from "@spinjs/spinnaret";\n</script>\n\n<div class={ui({ display: "grid" })}>x</div>\n`,
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:grid"), "svelte template call emits");
});

test("Astro frontmatter calls compile into the sheet", () => {
  const out = compileRecipesSheet({
    files: {
      "src/Page.astro": [
        `---`,
        `import { ui } from "@spinjs/spinnaret";`,
        `const box = ui({ display: "flex" });`,
        `---`,
        `<div class={box}>x</div>`,
      ].join("\n"),
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), "frontmatter call emits");
});

test("Astro template expressions compile into the sheet", () => {
  const out = compileRecipesSheet({
    files: {
      "src/Card.astro": [
        `---`,
        `import { ui } from "@spinjs/spinnaret";`,
        `---`,
        `<div class={ui({ display: "grid" })}>x</div>`,
      ].join("\n"),
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:grid"), "template call emits");
});

test("JS-family sources compile into the sheet", () => {
  const out = compileRecipesSheet({
    files: {
      "src/a.jsx": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "flex" });\n`,
      "src/b.js": `import { ui } from "@spinjs/spinnaret";\nexport const b = ui({ position: "absolute" });\n`,
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), ".jsx call emits");
  assert.ok(out.css.includes("position:absolute"), ".js call emits");
});

test("a converter turns its extension's source into scanned JS", () => {
  const seen: { source: string; path: string }[] = [];
  const out = compileRecipesSheet({
    files: { "src/note.mdx": "# Title\n" },
    converters: {
      ".mdx": (source, path) => {
        seen.push({ source, path });
        return `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ gap: 4 });\n`;
      },
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(seen, [{ source: "# Title\n", path: "src/note.mdx" }]);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("gap:4px"), "converted call emits");
});

test("a converter overrides the built-in for its extension", () => {
  const out = compileRecipesSheet({
    files: {
      "src/Page.astro": [
        `---`,
        `import { ui } from "@spinjs/spinnaret";`,
        `const box = ui({ width: 7 });`,
        `---`,
        `<div class={ui({ height: 9 })}>x</div>`,
      ].join("\n"),
    },
    converters: {
      ".astro": () => `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ gap: 4 });\n`,
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
  });
  assert.ok(out.css.includes("gap:4px"), "the converter's output compiles");
  assert.ok(!out.css.includes("width:7px"), "frontmatter conversion is suppressed");
  assert.ok(!out.css.includes("height:9px"), "template conversion is suppressed");
});

test("layered themes resolve $extends before compiling", () => {
  const out = compileRecipesSheet({
    files: {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ textStyle: "code" });\n`,
    },
    themes: {
      studio: {
        $extends: "minimal",
        font: { style: { display: (designLanguages.minimal.font as { style: { display: unknown } }).style.display } },
      } as never,
    },
    emitReset: false,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("u-textStyle_code"), "inherited style emits");
});

test("used keyframes append their blocks", () => {
  const out = compileRecipesSheet({
    files: {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nimport { animate } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear) });\n`,
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@keyframes spin {"), "block appends");
});

test("unknown keyframes diagnose against the manifest", () => {
  const out = compileRecipesSheet({
    files: {
      "src/app.ts": `import { ui } from "@spinjs/spinnaret";\nimport { animate } from "@spinjs/spinnaret";\nimport { tokens } from "@spinjs/theme/tokens";\nexport const a = ui({ animation: animate("bogus", tokens.motion.duration.loop, tokens.motion.easing.linear) });\n`,
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-value");
});

test("test files never compile", () => {
  const out = compileRecipesSheet({
    files: {
      "src/app.test.ts": `import { ui } from "@spinjs/spinnaret";\nexport const a = ui({ display: "bogus" });\n`,
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
});

test("non-code files never compile", () => {
  const withMarkup = compileRecipesSheet({
    files: {
      "src/app.spin": `<button class="flex">x</button>`,
      "index.html": `<div class="flex">x</div>`,
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  const empty = compileRecipesSheet({ files: {}, themes, emitReset: true, cache: createProjectCache() });
  deepStrictEqual(withMarkup.css, empty.css);
  deepStrictEqual(withMarkup.diagnostics, []);
});

test(".spin typed calls compile from script, attrs, and bags", () => {
  const out = compileRecipesSheet({
    files: {
      "spin/components/thing/basic.spin": [
        `<script lang="ts">`,
        `import { ui } from "@spinjs/spinnaret";`,
        `const base = ui({ display: "flex" });`,
        `</script>`,
        `<div class={ui({ color: "transparent" })}>`,
        `  <span {...s.Root({ base: ui({ gap: 4 }) })} />`,
        `</div>`,
        ``,
      ].join("\n"),
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), "script call emits");
  assert.ok(out.css.includes("color:transparent"), "attr call emits");
  assert.ok(out.css.includes("gap:4px"), "bag call emits");
});

test("included styles are proved against the mounting script, including after an edit", () => {
  const cache = createProjectCache();
  const compile = (property: "width" | "minWidth") =>
    compileRecipesSheet({
      files: {
        "spin/components/compact.spin": `<script>const measure = 37;</script><include file="./roomy.spin" />`,
        "spin/components/roomy.spin": `<script>
import { ui } from "@spinjs/spin";
const measure = 83;
</script>
<div class={ui({ ${property}: measure })}>Results</div>`,
      },
      themes,
      emitReset: false,
      cache,
    }).css;
  const first = compile("width");
  assert.match(first, /\{width:37px\}/);
  assert.match(first, /\{width:83px\}/);
  const edited = compile("minWidth");
  assert.match(edited, /\{min-width:37px\}/);
  assert.match(edited, /\{min-width:83px\}/);
});

test("spinToJs keeps every unit on its source line", () => {
  const js = spinToJs(
    [
      `<script lang="ts">`,
      `import { ui } from "@spinjs/spinnaret";`,
      `</script>`,
      ``,
      `<div class={ui({ display: "flex" })}>`,
      `  {ui({ color: "transparent" })}`,
      `</div>`,
      ``,
    ].join("\n"),
  );
  const lines = js.split("\n");
  assert.ok(lines[1]!.includes(`import { ui }`), "script line kept");
  assert.ok(lines[4]!.includes(`ui({ display: "flex" })`), "attr line kept");
  assert.ok(lines[5]!.includes(`ui({ color: "transparent" })`), "text line kept");
});

test("broken .spin markup still compiles the script", () => {
  const out = compileRecipesSheet({
    files: {
      "spin/components/thing/basic.spin": [
        `<script lang="ts">`,
        `import { ui } from "@spinjs/spinnaret";`,
        `const base = ui({ display: "flex" });`,
        `</script>`,
        `<div class={ui({ color: "red" })}>`,
        ``,
      ].join("\n"),
    },
    themes,
    emitReset: true,
    cache: createProjectCache(),
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("display:flex"), "script call emits");
  assert.ok(!out.css.includes("color:red"), "broken template skipped");
});

test("recipes diagnostics throw, warn, or silence by mode", () => {
  const diagnostics = [
    { code: "unknown-value", severity: "error", message: "x: bad", fix: "fix it" },
  ] as never;
  assert.throws(
    () =>
      throwOrReportRecipes(diagnostics, { strict: undefined, envMode: "build", report: () => {} }),
    /recipes: 1 problem/,
    "build throws",
  );
  assert.throws(
    () =>
      throwOrReportRecipes(diagnostics, { strict: true, envMode: "dev", report: () => {} }),
    /recipes: 1 problem/,
    "strict throws in dev",
  );
  let warned = "";
  throwOrReportRecipes(diagnostics, {
    strict: undefined,
    envMode: "dev",
    report: (m) => {
      warned = m;
    },
  });
  assert.ok(warned.includes("recipes: 1 problem"), "dev warns");
  let silent = false;
  throwOrReportRecipes(diagnostics, {
    strict: false,
    envMode: "build",
    report: () => {
      silent = true;
    },
  });
  assert.equal(silent, false);
});

test("spin conversions persist across generates and prune with membership", () => {
  const cache = createProjectCache();
  const spin = "<script>import { ui } from \"@spinjs/spinnaret\";</script><div class={ui({ display: \"flex\" })}></div>";
  const first = compileRecipesSheet({
    files: { "a.spin": spin, "b.spin": spin },
    themes,
    emitReset: false,
    cache,
  });
  deepStrictEqual(cache.spun.size, 2, "one conversion per spin file");
  const second = compileRecipesSheet({
    files: { "a.spin": spin },
    themes,
    emitReset: false,
    cache,
  });
  deepStrictEqual(cache.spun.size, 1, "removed file prunes");
  assert.ok(second.css.includes("display:flex"), "reused conversion emits");
  deepStrictEqual(second.diagnostics, first.diagnostics);
});

test("host typed ui() zone violations carry property coordinates and skip components", () => {
  const page = [
    'import { ui } from "@spinjs/spinnaret";',
    'export const a = ui({ display: "flex", color: "red", states: { hover: { backgroundColor: "red" } } });',
  ].join("\n");
  const out = compileRecipesSheet({
    files: {
      "src/Page.tsx": page,
      "spin/components/panel.ts": 'import { ui } from "@spinjs/spinnaret";\nexport const b = ui({ color: "red" });\n',
    },
    themes,
    emitReset: false,
    cache: createProjectCache(),
    utilities: ["layout", "spacing"],
    hostFile: (file) => file.startsWith("src/"),
  });
  const zone = out.diagnostics.filter((diagnostic) => diagnostic.code === "zone");
  deepStrictEqual(zone.length, 2);
  const color = zone.find((diagnostic) => diagnostic.message.includes('"color"'));
  assert(color !== undefined, "the color property is reported");
  const at = page.split("\n")[1]!.indexOf("color:") + 1;
  assert(color.message.includes(`src/Page.tsx:2:${at}:`), color.message);
  assert(color.message.includes("skin tier"), color.message);
  assert(color.fix.includes("host files may use layout/spacing"), color.fix);
  assert(zone.some((diagnostic) => diagnostic.message.includes('"backgroundColor"')), "state props are checked");
  assert(!zone.some((diagnostic) => diagnostic.message.includes("spin/components/panel.ts")));
});
