import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { designLanguages } from "@spinjs/theme";
import { classSitesOf } from "@spinjs/diagnostics";
import { analyzeStrictClasses, checkStrictClasses } from "../src/strict-classes.ts";

installNativeOxcParser();

const SOURCE = `<div class="attribute-dead"></div>
<button {...s.Trigger({ base: "bag-dead" })}>Go</button>`;

test("the build gate reads dead classes in attributes and bags alike", async () => {
  const sites = classSitesOf("example.spin", SOURCE).map((site) => site.value);
  for (const value of ["attribute-dead", "bag-dead"]) {
    ok(sites.includes(value), `the shared reader sees ${value}`);
  }

  const analysis = await analyzeStrictClasses({
    files: new Map([["/project/src/example.spin", SOURCE]]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("attribute-dead"), "the gate reports the attribute class");
  ok(dead.includes("bag-dead"), "the gate reports the bag class");
});

test("the build gate reads inline styles only from authored markup", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/examples.ts",
        [
          `export const quoted = '<span style="color: gray">Fees included</span>';`,
          "export const template = `<span style='color: gray'>Fees included</span>`;",
          '// <span style="color: gray">Fees included</span>',
          '/* <span style="color: gray">Fees included</span> */',
          `export const styled = ui({ color: "gray" });`,
        ].join("\n"),
      ],
      [
        "/project/src/examples.tsx",
        [
          `export const node = <pre>{"<span style=\\"color: gray\\">Fees included</span>"}</pre>;`,
          'export const template = `<span style="color: gray">Fees included</span>`;',
        ].join("\n"),
      ],
      ["/project/src/a.tsx", `<p style="color: red">x</p>`],
      ["/project/src/c.tsx", `<p className="flex">y</p>`],
      ["/project/src/d.ts", "const style = { color: 'red' };"],
      ["/project/src/e.tsx", `<p style={{ fontWeight: 600 }}>x</p>`],
      ["/project/src/f.tsx", `<p style={{ height, flex: 1 }}>x</p>`],
      ["/project/src/g.tsx", `<p style={{ color: cond ? cat.color : 'gray' }}>x</p>`],
      [
        "/project/src/real.html",
        [
          "<!doctype html>",
          '<html><head><meta charset="utf-8"><title>Fees</title></head><body>',
          '<!-- <span style="color: gray">Fees included</span> -->',
          "<script>const example = '<span style=\"color: gray\">Fees included</span>';</script>",
          "<style>.example { color: gray; }</style>",
          `<span style="color: red">Fees included</span>`,
          `<template><span style="font-weight: 600">Fees included</span></template>`,
          "</body></html>",
        ].join("\n"),
      ],
      [
        "/project/src/card.spin",
        [
          '<script lang="ts">',
          `const example = \`<span style="color: gray">Fees included</span>\`;`,
          `// <span style="color: gray">Fees included</span>`,
          "</script>",
          `<div style="color: red">Fees included</div>`,
        ].join("\n"),
      ],
      ["/project/src/card-object.spin", `<div style={{ fontWeight: 600 }}>x</div>`],
      ["/project/src/card-geometry.spin", `<div style={{ height: 4 }}>x</div>`],
      [
        "/project/src/App.vue",
        [
          "<script setup>",
          `const example = '<span style="color: gray">Fees included</span>';`,
          "</script>",
          "<template>",
          `<span style="color: red">Fees included</span>`,
          "</template>",
        ].join("\n"),
      ],
      [
        "/project/src/App.svelte",
        [
          "<script>",
          `const example = '<span style="color: gray">Fees included</span>';`,
          "</script>",
          `<!-- <span style="color: gray">Fees included</span> -->`,
          `<span style="color: red">Fees included</span>`,
        ].join("\n"),
      ],
      [
        "/project/src/Bound.vue",
        [
          "<script setup>",
          "const fromScript = {};",
          "</script>",
          "<template>",
          `<span :style="{ fontWeight: 600 }">Fees included</span>`,
          "</template>",
        ].join("\n"),
      ],
      [
        "/project/src/dynamic.vue",
        [
          "<script setup>",
          "const fromScript = {};",
          "</script>",
          "<template>",
          `<span :style="fromScript">Fees included</span>`,
          "</template>",
        ].join("\n"),
      ],
      [
        "/project/src/Page.astro",
        [
          "---",
          `const example = '<span style="color: gray">Fees included</span>';`,
          "---",
          `<span style="color: red">Fees included</span>`,
        ].join("\n"),
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  deepStrictEqual(analysis.inlineStyles, [
    "src/App.svelte",
    "src/App.vue",
    "src/Bound.vue",
    "src/Page.astro",
    "src/a.tsx",
    "src/card-object.spin",
    "src/card.spin",
    "src/e.tsx",
    "src/real.html",
  ]);
});

test("the build gate reads classes only from authored markup", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/card.tsx",
        [
          `export const example = '<div class="p-13 rounded-[7px]">Card</div>';`,
          'export const template = `<div class="p-13 rounded-[7px]">Card</div>`;',
          '// <div class="p-13 rounded-[7px]">Card</div>',
          '/* <div class="p-13 rounded-[7px]">Card</div> */',
          `<span class="dead-class">Card</span>`,
        ].join("\n"),
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  deepStrictEqual(
    analysis.dead.map((entry) => entry.cls),
    ["dead-class"],
  );
});

test("valid HTML optional end tags do not hide a later inline style", async () => {
  const themes = { minimal: designLanguages["minimal"]! };
  const root = "/project";
  const inert = await analyzeStrictClasses({
    files: new Map([["/project/src/list.html", "<ul>\n<li>One\n<li>Two\n</ul>\n"]]),
    themes,
    root,
  });
  deepStrictEqual(inert.inlineStyles, []);

  const liveFiles = new Map([
    ["/project/src/list.html", '<ul>\n<li>One\n<li>Two\n</ul>\n<p style="color: red">Bad</p>\n'],
  ]);
  const live = await analyzeStrictClasses({ files: liveFiles, themes, root });
  deepStrictEqual(live.inlineStyles, ["src/list.html"]);

  const reports: string[] = [];
  await checkStrictClasses({
    files: liveFiles,
    themes,
    root,
    envMode: "dev",
    report: (message) => reports.push(message),
  });
  deepStrictEqual(reports, [
    "[spin] `style=` in src/list.html bypasses the theme — spend the values through ui() or a primitive instead.",
  ]);
});

test("inert markup strings inside template expressions stay silent beside live markup", async () => {
  const themes = { minimal: designLanguages["minimal"]! };
  const root = "/project";
  const inert = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/example.vue",
        `<template><div>{{ '<span style="color: gray">x</span>' }}</div></template>`,
      ],
      ["/project/src/example.svelte", `<div>{'<span style="color: gray">x</span>'}</div>`],
      ["/project/src/example.astro", `---\n---\n<div>{'<span style="color: gray">x</span>'}</div>`],
      ["/project/src/example.spin", `<div>{'<span style="color: gray">x</span>'}</div>`],
    ]),
    themes,
    root,
  });
  deepStrictEqual(inert.inlineStyles, []);

  const live = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/live.astro",
        `---\n---\n<div>{items.map((item) => <span style="color: red">{item}</span>)}</div>`,
      ],
    ]),
    themes,
    root,
  });
  deepStrictEqual(live.inlineStyles, ["src/live.astro"]);
});

test("the build gate reports file-specific inline styles in dev and refuses in production", async () => {
  const input = {
    files: new Map([
      [
        "/project/src/card.tsx",
        `<><span class={ui({ color: "primary" })}>Good</span>\n<span style="color: red">Bad</span></>`,
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  };
  const reports: string[] = [];
  await checkStrictClasses({
    ...input,
    envMode: "dev",
    report: (message) => reports.push(message),
  });
  deepStrictEqual(reports, [
    "[spin] `style=` in src/card.tsx bypasses the theme — spend the values through ui() or a primitive instead.",
  ]);

  let refusal: unknown;
  try {
    await checkStrictClasses({
      ...input,
      envMode: "build",
      report: () => {},
    });
  } catch (error) {
    refusal = error;
  }
  ok(refusal instanceof Error, "production build refuses inline styles");
  ok(refusal.message.includes("src/card.tsx"), "refusal names the file");
});

test("the build gate ignores variant props on member-expression components", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/form.tsx",
        `<form.Root variant="default">x</form.Root>\n<badge variant="bogus">y</badge>`,
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(!dead.includes("default"), "a member component's variant prop is not a class");
  ok(dead.includes("bogus"), "a bare spin element's unknown variant still reports");
});
test("the build gate reads past typed calls to the classes beside them", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/card.tsx",
        [
          `const a = ui({ display: "flex", left: "1/2" });`,
          'const t = `<div class="static-dead ${ui({ display: "flex" })}">',
          `</div>\`;`,
          `<span class={cx("cx-silent", a)}>x</span>`,
        ].join("\n"),
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("static-dead"), "a static class beside a call still reports");
  ok(!dead.includes("cx-silent"), "a cx literal stays silent by the documented boundary");
  for (const fragment of ["ui({", "display:", "1/2", "flex", "a", "${", "}"]) {
    ok(!dead.includes(fragment), `a typed-call fragment never reports: ${fragment}`);
  }
});

test("the build gate reads past typed calls in spin attrs and bags", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/example.spin",
        [
          `<div {...s.Root({ base: ui({ display: "flex" }) })}>`,
          `  <span class={\`bag-dead \${ui({ left: "1/2" })}\`}>x</span>`,
          `  <span class={ui({ width: "full" })}>y</span>`,
          `  <span class={icon("chevron-down", { size: "sm" })}>z</span>`,
          `</div>`,
        ].join("\n"),
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("bag-dead"), "a static class beside a call still reports");
  for (const fragment of ["ui({", "display:", "1/2", "full", "flex", "chevron-down", "sm"]) {
    ok(!dead.includes(fragment), `a typed-call fragment never reports: ${fragment}`);
  }
});

test("the build gate reads past primitive and pattern calls", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      [
        "/project/src/card.tsx",
        [
          `const a = cx(button({ tone: "bare", size: "sm" }), ui({ display: "flex" }));`,
          `const b = Stack({ gap: tokens.spacing[2] });`,
          `<span class="static-dead">x</span>`,
        ].join("\n"),
      ],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("static-dead"), "a static class beside calls still reports");
  for (const fragment of ["bare", "sm", "Stack", "button", "tone:"]) {
    ok(!dead.includes(fragment), `a call fragment never reports: ${fragment}`);
  }
});

test("the inline-style gate covers markdown, MDX, and SVG web documents", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      ["/project/docs/card.md", '# Card\n\n<span style="color: red">Live HTML</span>\n'],
      ["/project/docs/card.mdx", '# Card\n\n<span style="color: red">Live HTML</span>\n'],
      ["/project/src/icon.svg", '<svg viewBox="0 0 10 10"><path style="fill: red" d="M0 0"/></svg>'],
      ["/project/src/notes.txt", '<span style="color: red">Plain text</span>'],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  deepStrictEqual(analysis.inlineStyles, [
    "docs/card.md",
    "docs/card.mdx",
    "src/icon.svg",
  ]);
});
