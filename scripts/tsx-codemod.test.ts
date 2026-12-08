import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { convertFile, emitTsxClassString } from "./tsx-codemod.ts";

test("plain utilities emit one ui call", () => {
  const out = emitTsxClassString("flex items-center gap-4");
  assert.ok("js" in out);
  if ("js" in out) {
    deepStrictEqual(out.js, `ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] })`);
    deepStrictEqual(out.imports.includes("ui"), true);
    deepStrictEqual(out.imports.includes("tokens"), true);
  }
});

test("breakpoints become responsive maps", () => {
  const out = emitTsxClassString("flex md:grid lg:flex");
  assert.ok("js" in out);
  if ("js" in out) {
    deepStrictEqual(out.js, `ui({ display: { base: "flex", md: "grid", lg: "flex" } })`);
  }
});

test("breakpoint-only props omit base", () => {
  const out = emitTsxClassString("md:hidden");
  assert.ok("js" in out);
  if ("js" in out) deepStrictEqual(out.js, `ui({ display: { md: "none" } })`);
});

test("states nest", () => {
  const out = emitTsxClassString("border hover:border-primary");
  assert.ok("js" in out);
  if ("js" in out) {
    assert.ok(out.js.includes(`states: { hover: { borderColor: tokens.color.primary } }`), out.js);
  }
});

test("shortcuts expand inline", () => {
  const out = emitTsxClassString("stack-sm");
  assert.ok("js" in out);
  if ("js" in out) {
    deepStrictEqual(
      out.js,
      `ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })`,
    );
  }
});

test("drawer one-offs inline", () => {
  const out = emitTsxClassString("drawer-scroll");
  assert.ok("js" in out);
  if ("js" in out) deepStrictEqual(out.js, `ui({ minHeight: 0, minWidth: 0, flex: 1 })`);
});

test("icons stay literal beside the call", () => {
  const out = emitTsxClassString("i-lucide-x icon-sm shrink-0");
  assert.ok("js" in out);
  if ("js" in out) {
    assert.ok(out.js.startsWith(`cx("i-lucide-x", ui({`), out.js);
    assert.ok(out.js.includes(`fontSize: tokens.icon.sm`), out.js);
    assert.ok(out.js.includes(`flexShrink: 0`), out.js);
    deepStrictEqual(out.imports.includes("cx"), true);
  }
});

test("unknowns skip with reason", () => {
  const out = emitTsxClassString("flex wobble-widget");
  assert.ok("skip" in out);
  if ("skip" in out) deepStrictEqual(out.skip, "wobble-widget");
});

test("stacked variants skip", () => {
  const out = emitTsxClassString("md:hover:flex");
  assert.ok("skip" in out);
});

test("templates and dynamics never match: convertFile only rewrites static spans", () => {
  const { text, out } = convertFile(
    `export const a = () => <div class="flex gap-2">x</div>;\nexport const b = (c) => <div class={c ? "flex" : "grid"}>y</div>;\n`,
    "a.tsx",
  );
  deepStrictEqual(out.converted, 1);
  deepStrictEqual(out.skipped, []);
  assert.ok(text.includes(`class={ui({ display: "flex", gap: tokens.spacing[2] })}`), text);
  assert.ok(text.includes(`class={c ? "flex" : "grid"}`), "dynamic untouched");
  assert.ok(text.includes(`from "@spinjs/spinnaret/runtime"`), "runtime imported");
  assert.ok(text.includes(`from "@spinjs/theme/tokens"`), "tokens imported");
});

test("imports merge into existing lines", () => {
  const { text } = convertFile(
    `import { ui } from "@spinjs/spinnaret/runtime";\nexport const a = () => <div class="flex gap-2">x</div>;\n`,
    "a.tsx",
  );
  assert.ok(text.includes(`import { ui } from "@spinjs/spinnaret/runtime";`), text);
  assert.ok(text.includes(`import { tokens } from "@spinjs/theme/tokens";`), text);
});


test("button tones and sizes combine on buttons", () => {
  const out = emitTsxClassString("subtle s-sm inline-flex items-center", "button");
  assert.ok("js" in out);
  if ("js" in out) {
    assert.ok(out.js.includes(`button({ tone: "subtle", size: "sm" })`), out.js);
    assert.ok(out.js.includes(`ui({ display: "inline-flex", alignItems: "center" })`), out.js);
    assert.ok(out.js.startsWith("cx("), out.js);
    deepStrictEqual(out.imports.includes("button"), true);
  }
});

test("bare tones off buttons skip", () => {
  const out = emitTsxClassString("subtle", "span");
  assert.ok("skip" in out);
});

test("badge compounds map tone and style", () => {
  const plain = emitTsxClassString("badge-success", "span");
  assert.ok("js" in plain && plain.js === `badge({ tone: "success" })`, JSON.stringify(plain));
  const muted = emitTsxClassString("badge-accent-muted", "badge");
  assert.ok("js" in muted && muted.js === `badge({ tone: "accent", style: "muted" })`, JSON.stringify(muted));
  const bare = emitTsxClassString("badge", "span");
  assert.ok("js" in bare && bare.js === `badge({  })`, JSON.stringify(bare));
});

test("opacity suffixes tint through mix", () => {
  const out = emitTsxClassString("bg-surface/40");
  assert.ok("js" in out);
  if ("js" in out) {
    assert.ok(out.js.includes(`mix(tokens.color.surface, "transparent", 40)`), out.js);
    deepStrictEqual(out.imports.includes("mix"), true);
  }
});

test("fractions keep their own mapping", () => {
  const out = emitTsxClassString("w-1/2");
  assert.ok("js" in out);
  if ("js" in out) assert.ok(out.js.includes(`"1/2"`), out.js);
});

test("engine-new tokens resolve", () => {
  for (
    const [input, want] of [
      ["max-w-prose", "ch(65)"],
      ["max-w-screen-lg", "tokens.breakpoint.lg"],
      ["start-0", "insetInlineStart: 0"],
      ["scroll-mt-20", "tokens.spacing[20]"],
      ["break-all", "wordBreak"],
      ["isolate", "isolation"],
      ["translate-none", "translate"],
      ["transition-opacity", "transitionProperty"],
      ["whitespace-pre-wrap", "pre-wrap"],
      ["anchor-release-menu", "--release-menu"],
      ["position-area-bottom-span-right", "bottom span-right"],
    ] as const
  ) {
    const out = emitTsxClassString(input);
    assert.ok("js" in out && out.js.includes(want), `${input} → ${want}: ${JSON.stringify(out)}`);
  }
});

test("sr-only expands to its rule", () => {
  const out = emitTsxClassString("sr-only");
  assert.ok("js" in out);
  if ("js" in out) {
    assert.ok(out.js.includes(`clipPath: inset(pct(50))`), out.js);
    assert.ok(out.js.includes(`position: "absolute"`), out.js);
  }
});

test("sizes route by element", () => {
  const sw = emitTsxClassString("s-md", "swatch");
  assert.ok("js" in sw && sw.js === `swatch({ size: "md" })`, JSON.stringify(sw));
  const field = emitTsxClassString("s-sm w-full", "input");
  assert.ok("js" in field && field.js.includes(`field({ size: "sm" })`), JSON.stringify(field));
  const badge = emitTsxClassString("s-sm badge-accent-muted", "badge");
  assert.ok(
    "js" in badge && badge.js === `badge({ tone: "accent", style: "muted", size: "sm" })`,
    JSON.stringify(badge),
  );
  const stray = emitTsxClassString("s-sm", "div");
  assert.ok("skip" in stray);
});

test("panel and join map to their primitives", () => {
  const panel = emitTsxClassString("stack panel m-4", "div");
  assert.ok("js" in panel && panel.js.includes(`panel({})`), JSON.stringify(panel));
  const join = emitTsxClassString("join", "div");
  assert.ok("js" in join && join.js === `join({})`, JSON.stringify(join));
});

test("backdrop blur spends px helpers", () => {
  const out = emitTsxClassString("backdrop-blur-xs");
  assert.ok("js" in out && out.js.includes(`backdropFilter: blur(2)`), JSON.stringify(out));
});

test("currentColor tints through mix", () => {
  const out = emitTsxClassString("border-current/20");
  assert.ok("js" in out);
  if ("js" in out) {
    assert.ok(out.js.includes(`mix("currentColor", "transparent", 20)`), out.js);
  }
});

test("viewport and calc arbitraries map", () => {
  const vw = emitTsxClassString("max-w-[90vw]");
  assert.ok("js" in vw && vw.js.includes(`maxWidth: vw(90)`), JSON.stringify(vw));
  const calc = emitTsxClassString("max-w-[calc(100vw-2rem)]");
  assert.ok(
    "js" in calc && calc.js.includes(`maxWidth: sub(vw(100), rem(2))`),
    JSON.stringify(calc),
  );
});

test("imports land past headers and multi-line blocks", () => {
  const { text } = convertFile(
    `/**\n * Doc.\n */\nimport {\n  a,\n  b,\n} from "solid-js";\n\nexport const x = () => <div class="flex">y</div>;\n`,
    "a.tsx",
  );
  const lines = text.split("\n");
  deepStrictEqual(lines[0], `/**`);
  const at = lines.findIndex((l) => l.includes("@spinjs/spinnaret/runtime"));
  assert.ok(at > lines.findIndex((l) => l.includes('from "solid-js"')), text);
});

test("imports merge into multi-line blocks", () => {
  const { text } = convertFile(
    `import {\n  ui,\n} from "@spinjs/spinnaret/runtime";\nexport const x = () => <div class="flex i-lucide-x">y</div>;\n`,
    "a.tsx",
  );
  assert.ok(text.includes(`  ui,\n  cx,`), text);
});

test("multiple states merge into one object", () => {
  const out = emitTsxClassString("hover:bg-surface disabled:opacity-50");
  assert.ok("js" in out);
  if ("js" in out) {
    deepStrictEqual(out.js.match(/states: \{/g)?.length, 1);
    assert.ok(out.js.includes(`hover: { backgroundColor: tokens.color.surface }`), out.js);
    assert.ok(out.js.includes(`disabled: { opacity: 0.5 }`), out.js);
  }
});