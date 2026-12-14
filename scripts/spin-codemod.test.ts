import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { convertFile, emitClassString } from "./spin-codemod.ts";

/** The emitted JS, asserting the input maps (unmappable inputs keep or skip). */
function js(input: string): string {
  const out = emitClassString(input);
  assert(out !== undefined && "js" in out, `expected js for ${input}`);
  return out.js;
}


test("plain utilities emit one ui call", () => {
  deepStrictEqual(
    emitClassString("flex items-center gap-2"),
    {
      js: `ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })`,
      imports: ["tokens", "ui"],
    },
  );
});

test("states nest", () => {
  deepStrictEqual(
    emitClassString("flex hover:bg-surface"),
    {
      js: `ui({ display: "flex", states: { hover: { backgroundColor: tokens.color.surface } } })`,
      imports: ["tokens", "ui"],
    },
  );
});

test("ring width and color merge into one shadow", () => {
  deepStrictEqual(
    emitClassString("ring-2 ring-border-strong"),
    {
      js: `ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) })`,
      imports: ["outset", "tokens", "ui"],
    },
  );
});

test("primitives stay literal", () => {
  deepStrictEqual(emitClassString("button-ghost button-sm"), { keep: true });
  deepStrictEqual(emitClassString("field-bare"), { keep: true });
  deepStrictEqual(emitClassString("visually-hidden"), { keep: true });
  deepStrictEqual(emitClassString("i-lucide-x"), { keep: true });
});

test("mixed strings template", () => {
  deepStrictEqual(
    emitClassString("field-bare w-20 rounded-sm"),
    {
      js: "`field-bare ${ui({ width: tokens.spacing[20], borderRadius: tokens.radius.sm })}`",
      imports: ["tokens", "ui"],
    },
  );
});

test("fractions, negatives, and arbitrary values emit", () => {
  deepStrictEqual(js("left-1/2"), `ui({ left: "1/2" })`);
  deepStrictEqual(
    js("-mx-4"),
    `ui({ marginInline: neg(tokens.spacing[4]) })`,
  );
  deepStrictEqual(js("w-[2px]"), `ui({ width: 2 })`);
  deepStrictEqual(js("max-w-[20rem]"), `ui({ maxWidth: rem(20) })`);
  deepStrictEqual(emitClassString("top-[6%]"), { js: `ui({ top: pct(6) })`, imports: ["pct", "ui"] });
});

test("text styles map", () => {
  deepStrictEqual(js("type-caption"), `ui({ textStyle: "caption" })`);
});

test("border triples spell three props", () => {
  deepStrictEqual(
    js("border-b"),
    `ui({ borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })`,
  );
  deepStrictEqual(
    js("border-2"),
    `ui({ borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border })`,
  );
});

test("axis scales split", () => {
  deepStrictEqual(js("scale-x-0"), `ui({ scale: scale(0, 1) })`);
  deepStrictEqual(
    js("not-last:flex-1"),
    `ui({ flex: 1, states: { last: { flex: "none" } } })`,
  );
});

test("dead tokens swap to their live spellings", () => {
  deepStrictEqual(emitClassString("sr-only"), { keep: "visually-hidden" });
  deepStrictEqual(emitClassString("secondary"), { keep: "button-secondary" });
  deepStrictEqual(js("bg-button-primary"), `ui({ backgroundColor: tokens.color.primary })`);
});

test("unmappable tokens skip with reason", () => {
  deepStrictEqual(
    emitClassString("flex aria-[selected=true]:bg-selected"),
    { skip: "aria-[selected=true]:bg-selected" },
  );
  deepStrictEqual(emitClassString("flex wobble-wobble"), { skip: "wobble-wobble" });
  deepStrictEqual(emitClassString("flex ring-0"), { skip: "ring-0" });
  deepStrictEqual(emitClassString("flex row-list"), { skip: "row-list" });
});

test("convertFile rewrites attrs and bags and adds imports", () => {
  const out = convertFile(
    [
      `<script lang="ts">`,
      `import { tags } from "../tags.machine.ts";`,
      `const t = tags({});`,
      `</script>`,
      `<div class="flex w-full">`,
      `  <span {...t.Item({ base: "truncate", highlighted: "text-primary" })}>x</span>`,
      `</div>`,
      ``,
    ].join("\n"),
  );
  deepStrictEqual(out.skipped, []);
  const text = "text" in out ? out.text : "";
  assert.ok(text.includes(`import { ui } from "@spinjs/spinnaret/runtime";`), "ui import added");
  assert.ok(text.includes(`class={ui({ display: "flex", width: "full" })}`), "attr rewritten");
  assert.ok(
    text.includes(`base: ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })`),
    "bag base rewritten",
  );
  assert.ok(text.includes(`highlighted: ui({ color: tokens.color.primary })`), "bag state rewritten");
  assert.ok(text.includes(`import { tokens } from "@spinjs/theme/tokens";`), "tokens import added");
});

test("convertFile skips files with unmappable tokens", () => {
  const out = convertFile(
    [
      `<script lang="ts">`,
      `import { tags } from "../tags.machine.ts";`,
      `const t = tags({});`,
      `</script>`,
      `<div class="flex wobble-wobble">x</div>`,
      ``,
    ].join("\n"),
  );
  deepStrictEqual(out.skipped, ["wobble-wobble"]);
  deepStrictEqual("text" in out, false);
});

test("convertFile leaves kept literals alone", () => {
  const out = convertFile(
    [
      `<script lang="ts">`,
      `import { tags } from "../tags.machine.ts";`,
      `const t = tags({});`,
      `</script>`,
      `<div class="button-ghost visually-hidden">x</div>`,
      ``,
    ].join("\n"),
  );
  deepStrictEqual(out.skipped, []);
  const text = "text" in out ? out.text : "";
  assert.ok(text.includes(`class="button-ghost visually-hidden"`), "untouched");
  assert.ok(!text.includes("@spinjs/spinnaret"), "no imports added");
});

test("convertFile imports every helper a calc value emits", () => {
  const out = convertFile(
    [
      `<script lang="ts">`,
      `import { tags } from "../tags.machine.ts";`,
      `const t = tags({});`,
      `</script>`,
      `<div class="max-w-[calc(100vw-2rem)]">x</div>`,
      ``,
    ].join("\n"),
  );
  deepStrictEqual(out.skipped, []);
  const text = "text" in out ? out.text : "";
  assert.ok(text.includes(`class={ui({ maxWidth: sub(vw(100), rem(2)) })}`), "calc rewritten");
  assert.ok(
    text.includes(`import { rem, sub, vw, ui } from "@spinjs/spinnaret/runtime";`),
    "calc helpers imported",
  );
});
