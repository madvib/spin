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
    matched: new Set(),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(dead.includes("attribute-dead"), "the gate reports the attribute class");
  ok(dead.includes("bag-dead"), "the gate reports the bag class");
});

test("the build gate ignores variant props on member-expression components", async () => {
  const analysis = await analyzeStrictClasses({
    files: new Map([[
      "/project/src/form.tsx",
      `<form.Root variant="default">x</form.Root>\n<badge variant="bogus">y</badge>`,
    ]]),
    matched: new Set(),
    themes: { minimal: designLanguages["minimal"]! },
    root: "/project",
  });
  const dead = analysis.dead.map((entry) => entry.cls);
  ok(!dead.includes("default"), "a member component's variant prop is not a class");
  ok(dead.includes("bogus"), "a bare spin element's unknown variant still reports");
});
