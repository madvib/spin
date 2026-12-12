import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { Box, Grid, Row, Stack, compilePattern, resolveProps } from "../src/patterns.ts";
import { tokens } from "@spinjs/theme/tokens";
import { autoFill, pct, rem } from "../src/values.ts";
import { callSites } from "../src/usage.ts";
import { installNativeOxcParser } from "../src/node-parser.ts";

installNativeOxcParser();

test("stack props compile to flex declarations", () => {
  const out = compilePattern({ direction: "column", gap: tokens.spacing[4] }, ["sm"]);
  assert.ok(out.css.includes("flex-direction:column"), "direction emits");
  assert.ok(out.css.includes("gap:var(--spacing-4)"), "token gap lowers");
  assert.ok(out.cls.startsWith("pat-"), "stable class prefix");
});

test("responsive objects emit base plus media queries", () => {
  const out = compilePattern(
    { direction: { base: "column", sm: "row" }, gap: tokens.spacing[2] },
    ["sm"],
    { sm: "40rem" },
  );
  assert.ok(out.css.includes("flex-direction:column"), "base emits");
  assert.ok(out.css.includes("@media(min-width:40rem)"), "breakpoint emits");
  assert.ok(out.css.includes("flex-direction:row"), "override emits");
});

test("geometry numbers emit px, pct emits percent", () => {
  const out = compilePattern({ width: 320, maxWidth: "full", gap: { base: 8 } }, ["sm"]);
  assert.ok(out.css.includes("width:320px"), "number lowers to px");
  assert.ok(out.css.includes("max-width:100%"), "full lowers");
  const out2 = compilePattern({ width: pct(50) }, ["sm"]);
  assert.ok(out2.css.includes("width:50%"), "pct lowers");
});

test("start/end align to flex-start/flex-end, between wins ties documented", () => {
  const out = compilePattern({ align: "start", justify: "between" }, ["sm"]);
  assert.ok(out.css.includes("align-items:flex-start"), "start maps");
  assert.ok(out.css.includes("justify-content:space-between"), "between maps");
});

test("usage proof parses primitive calls from TS", () => {
  const calls = callSites(`badge({ tone: "primary" });\nbadge();\nother(1);`, ["badge"]);
  deepStrictEqual(calls, [
    { fn: "badge", arg: { tone: "primary" } },
    { fn: "badge", arg: {} },
  ]);
});

test("usage proof reads token and pct calls inside props", () => {
  const calls = callSites(`Stack({ gap: tokens.spacing[2], width: pct(50) });`, ["Stack"]);
  deepStrictEqual(calls.length, 1);
  deepStrictEqual(calls[0]!.arg["gap"], { token: "spacing.2" });
  deepStrictEqual(calls[0]!.arg["width"], { pct: 50 });
});

test("usage proof reads responsive objects", () => {
  const calls = callSites(`Stack({ direction: { base: "column", sm: "row" } });`, ["Stack"]);
  deepStrictEqual(calls[0]!.arg["direction"], { base: "column", sm: "row" });
});

test("dynamic call arguments are reported, never guessed", () => {
  const calls = callSites(`badge(opts);\nStack({ ...spread });`, ["badge", "Stack"]);
  deepStrictEqual(calls.length, 0);
});

test("pattern output carries its layer", () => {
  const out = compilePattern({ direction: "column" }, ["sm"]);
  assert.ok(out.css.startsWith("@layer patterns{"), "patterns layer wraps");
});

test("identical calls share one class, different calls differ", () => {
  const a = compilePattern({ direction: "column", gap: 8 }, ["sm"]);
  const b = compilePattern({ direction: "column", gap: 8 }, ["sm"]);
  const c = compilePattern({ direction: "row", gap: 8 }, ["sm"]);
  assert.equal(a.cls, b.cls);
  assert.notEqual(a.cls, c.cls);
});

test("resolveProps injects pattern defaults identically everywhere", () => {
  deepStrictEqual(resolveProps("Row", { gap: 8 }), {
    display: "flex",
    direction: "row",
    gap: 8,
    minWidth: 0,
  });
  deepStrictEqual(resolveProps("Stack", { gap: 8 }), {
    display: "flex",
    direction: "column",
    gap: 8,
    minWidth: 0,
    minHeight: 0,
  });
  deepStrictEqual(resolveProps("Stack", { direction: "row", gap: 8 }), {
    display: "flex",
    direction: "row",
    gap: 8,
    minWidth: 0,
    minHeight: 0,
  });
  deepStrictEqual(resolveProps("Row", { display: "block", gap: 8 }), {
    direction: "row",
    display: "block",
    gap: 8,
    minWidth: 0,
  });
  deepStrictEqual(resolveProps("Grid", { columns: 3 }), {
    display: "grid",
    columns: 3,
    minWidth: 0,
  });
  deepStrictEqual(resolveProps("Box", { gap: 8 }), { gap: 8 });
});

test("containment defaults: flex/grid patterns carry min-width:0 on container and children", () => {
  const stack = compilePattern(
    resolveProps("Stack", {}) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(stack.css.includes("min-width:0"), "stack container min-width");
  assert.ok(stack.css.includes("min-height:0"), "stack container min-height");
  assert.ok(stack.css.includes(`.${stack.cls}>*{min-width:0;min-height:0}`), "stack children");
  const row = compilePattern(
    resolveProps("Row", {}) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(row.css.includes("min-width:0"), "row container min-width");
  assert.ok(row.css.includes(`.${row.cls}>*{min-width:0}`), "row children");
  assert.ok(!row.css.includes("min-height:0"), "row has no column min-height");
  const grid = compilePattern(
    resolveProps("Grid", { columns: 3 }) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(grid.css.includes("display:grid"), "grid displays");
  assert.ok(grid.css.includes("min-width:0"), "grid container min-width");
  assert.ok(grid.css.includes(`.${grid.cls}>*{min-width:0}`), "grid children");
});

test("author-set min sizes win over containment defaults; Box stays an uncontained block", () => {
  deepStrictEqual(resolveProps("Stack", { minWidth: 120 })["minWidth"], 120);
  const stack = compilePattern(
    resolveProps("Stack", { minWidth: 120 }) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(stack.css.includes("min-width:120px"), "author min-width emits");
  const box = compilePattern(
    resolveProps("Box", {}) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(!box.css.includes("display:"), "Box defaults to block (no display emitted)");
  assert.ok(!box.css.includes("min-width:0"), "Box carries no containment");
  assert.ok(!box.css.includes(">*"), "Box emits no child rule");
});

test("stack and row patterns establish flex containers", () => {
  const row = compilePattern(
    resolveProps("Row", { gap: 8 }) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(row.css.includes("display:flex"), "row displays");
  assert.ok(row.css.includes("flex-direction:row"), "row directs");
  const stack = compilePattern(
    resolveProps("Stack", { gap: 8 }) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(stack.css.includes("display:flex"), "stack displays");
});

test("value reader parses mix() calls", () => {
  const calls = callSites(`x({ bg: mix(tokens.color.surface, tokens.color.primary, 92) });`, ["x"]);
  deepStrictEqual(calls[0]!.arg["bg"], {
    mix: [{ token: "color.surface" }, { token: "color.primary" }, 92],
  });
});

test("pattern runtimes return the compiled class", () => {
  const cases = [
    ["Stack", Stack({ gap: tokens.spacing[2] }), { gap: tokens.spacing[2] }],
    ["Row", Row({ align: "center", gap: 8 }), { align: "center", gap: 8 }],
    [
      "Box",
      Box({ display: "inline-flex", gap: { base: 4, sm: 8 } }),
      { display: "inline-flex", gap: { base: 4, sm: 8 } },
    ],
    ["Grid", Grid({ columns: 3 }), { columns: 3 }],
  ] as const;
  for (const [fn, cls, props] of cases) {
    const out = compilePattern(
      resolveProps(fn, props as Record<string, unknown>) as Parameters<typeof compilePattern>[0],
      ["sm"],
      { sm: "40rem" },
    );
    deepStrictEqual(cls, out.cls, `${fn} runtime matches compiler`);
  }
});

test("wrap and inline-flex display emit", () => {
  const out = compilePattern(
    resolveProps("Row", { align: "center", wrap: "wrap", gap: 8 }) as Parameters<
      typeof compilePattern
    >[0],
    ["sm"],
  );
  assert.ok(out.css.includes("flex-wrap:wrap"), "wrap emits");
  const inline = compilePattern({ display: "inline-flex", gap: 4 }, ["sm"]);
  assert.ok(inline.css.includes("display:inline-flex"), "inline-flex emits");
});

test("stack shortcut shapes emit exact flex columns", () => {
  const out = compilePattern(
    resolveProps("Stack", { gap: tokens.spacing[2] }) as Parameters<typeof compilePattern>[0],
    ["sm"],
  );
  assert.ok(out.css.includes("display:flex"), "flex displays");
  assert.ok(out.css.includes("flex-direction:column"), "column directs");
  assert.ok(out.css.includes("gap:var(--spacing-2)"), "gap lowers");
});

test("cluster, split, and inline shortcut shapes emit exactly", () => {
  const cluster = compilePattern(
    resolveProps("Row", { align: "center", wrap: "wrap", gap: 8 }) as Parameters<
      typeof compilePattern
    >[0],
    ["sm"],
  );
  assert.ok(cluster.css.includes("flex-wrap:wrap"), "cluster wraps");
  assert.ok(cluster.css.includes("align-items:center"), "cluster aligns");
  const split = compilePattern(
    resolveProps("Row", { align: "center", justify: "between", gap: 16 }) as Parameters<
      typeof compilePattern
    >[0],
    ["sm"],
  );
  assert.ok(split.css.includes("justify-content:space-between"), "split justifies");
  const inline = compilePattern({ display: "inline-flex", align: "center", gap: 4 }, ["sm"]);
  assert.ok(inline.css.includes("display:inline-flex"), "inline displays");
  assert.ok(inline.css.includes("gap:4px"), "inline gaps");
});

test("reversed responsive keys emit narrower media queries before wider ones", () => {
  const out = compilePattern({ gap: { lg: 32, base: 4, sm: 8 } }, ["sm", "lg"], {
    sm: "40rem",
    lg: "64rem",
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("gap:4px"), "base gap emits");
  const smAt = out.css.indexOf("@media(min-width:40rem)");
  const lgAt = out.css.indexOf("@media(min-width:64rem)");
  assert.ok(smAt >= 0 && lgAt > smAt, "sm media precedes lg media");
  assert.ok(out.css.indexOf("gap:32px") > lgAt, "wider declaration lands in the wider block");
});

test("unknown breakpoint keys diagnose with the valid list and keep siblings", () => {
  const out = compilePattern({ gap: { base: 4, sm: 8, xxl: 99 } }, ["sm"], { sm: "40rem" });
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]?.code, "unknown-value");
  assert.ok(out.diagnostics[0]!.message.includes('"xxl"'), "names the breakpoint");
  assert.ok(out.diagnostics[0]!.message.includes('"gap"'), "names the prop");
  assert.ok(out.diagnostics[0]!.fix.includes("sm"), "lists the valid breakpoints");
  assert.ok(out.css.includes("gap:4px"), "base gap emits");
  assert.ok(out.css.includes("gap:8px"), "valid breakpoint emits");
});

test("max breakpoint keys emit below-breakpoint buckets", () => {
  const out = compilePattern(
    {
      display: {
        base: "flex",
        "max-lg": "block",
        "@shell.max-md": "none",
      },
    },
    ["sm", "md", "lg"],
    { sm: "40rem", md: "48rem", lg: "64rem" },
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@media(width < 64rem)"), "media max bucket");
  assert.ok(out.css.includes("@container shell (width < 48rem)"), "container max bucket");
});

test("grid auto-fill columns emit intrinsic repetition", () => {
  const out = compilePattern({ columns: autoFill(rem(16)) }, ["sm", "lg"], {
    sm: "40rem",
    lg: "64rem",
  });
  deepStrictEqual(out.diagnostics, []);
  assert.ok(
    out.css.includes("grid-template-columns:repeat(auto-fill,minmax(16rem,1fr))"),
    "auto-fill track emits",
  );
});

test("container responsive keys emit @container rules after media", () => {
  const out = compilePattern(
    { display: { base: "flex", lg: "grid", "@lg": "block", "@sidebar.sm": "none" } },
    ["sm", "lg"],
    { sm: "40rem", lg: "64rem" },
  );
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes("@media(min-width:64rem)"), "media rule");
  assert.ok(out.css.includes("@container(min-width:64rem)"), "unnamed container rule");
  assert.ok(out.css.includes("@container sidebar (min-width:40rem)"), "named container rule");
  assert.ok(
    out.css.indexOf("@media(min-width:64rem)") < out.css.indexOf("@container(min-width:64rem)"),
    "container rules sort after media",
  );
});
