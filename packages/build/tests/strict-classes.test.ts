import { test } from "bun:test";
import { ok } from "node:assert/strict";
import { designLanguages } from "@spinjs/theme";
import { classSitesOf } from "@spinjs/diagnostics";
import { analyzeStrictClasses } from "../src/strict-classes.ts";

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

test("the build gate reports style= attributes in markup and template strings", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([
      ["/project/src/a.tsx", `<p style="color: red">x</p>`],
      ["/project/src/b.ts", "const html = `<p style=\"color: red\">x</p>`;"],
      ["/project/src/c.tsx", `<p className="flex">y</p>`],
      ["/project/src/d.ts", "const style = { color: 'red' };"],
      ["/project/src/e.tsx", `<p style={{ fontWeight: 600 }}>x</p>`],
      ["/project/src/f.tsx", `<p style={{ height, flex: 1 }}>x</p>`],
      ["/project/src/g.tsx", `<p style={{ color: cond ? cat.color : 'gray' }}>x</p>`],
    ]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  ok(analysis.inlineStyles.includes("src/a.tsx"), "html style attribute reports");
  ok(analysis.inlineStyles.includes("src/b.ts"), "template-string style attribute reports");
  ok(!analysis.inlineStyles.includes("src/c.tsx"), "class-only markup stays silent");
  ok(!analysis.inlineStyles.includes("src/d.ts"), "a style variable assignment stays silent");
  ok(analysis.inlineStyles.includes("src/e.tsx"), "a literal theme value in a style object reports");
  ok(!analysis.inlineStyles.includes("src/f.tsx"), "dynamic and non-theme style values stay silent");
  ok(!analysis.inlineStyles.includes("src/g.tsx"), "a ternary value is dynamic, not a literal, even when a branch is literal");
});

test("the build gate ignores variant props on member-expression components", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([[
      "/project/src/form.tsx",
      `<form.Root variant="default">x</form.Root>\n<badge variant="bogus">y</badge>`,
    ]]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(!dead.includes("default"), "a member component's variant prop is not a class");
  ok(dead.includes("bogus"), "a bare spin element's unknown variant still reports");
});
test("the build gate reads past typed calls to the classes beside them", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([[
      "/project/src/card.tsx",
      [
        `const a = ui({ display: "flex", left: "1/2" });`,
        "const t = `<div class=\"static-dead ${ui({ display: \"flex\" })}\">",
        `</div>\`;`,
        `<span class={cx("cx-silent", a)}>x</span>`,
      ].join("\n"),
    ]]),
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
    files: new Map([[
      "/project/src/example.spin",
      [
        `<div {...s.Root({ base: ui({ display: "flex" }) })}>`,
        `  <span class={\`bag-dead \${ui({ left: "1/2" })}\`}>x</span>`,
        `  <span class={ui({ width: "full" })}>y</span>`,
        `  <span class={icon("chevron-down", { size: "sm" })}>z</span>`,
        `</div>`,
      ].join("\n"),
    ]]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("bag-dead"), "a static class beside a call still reports");
  for (
    const fragment of ["ui({", "display:", "1/2", "full", "flex", "chevron-down", "sm"]
  ) {
    ok(!dead.includes(fragment), `a typed-call fragment never reports: ${fragment}`);
  }
});

test("the build gate reads past primitive and pattern calls", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([[
      "/project/src/card.tsx",
      [
        `const a = cx(button({ tone: "bare", size: "sm" }), ui({ display: "flex" }));`,
        `const b = Stack({ gap: tokens.spacing[2] });`,
        `<span class="static-dead">x</span>`,
      ].join("\n"),
    ]]),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("static-dead"), "a static class beside calls still reports");
  for (const fragment of ["bare", "sm", "Stack", "button", "tone:"]) {
    ok(!dead.includes(fragment), `a call fragment never reports: ${fragment}`);
  }
});
