import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  buildAuditContext,
  classifyToken,
  extractTokens,
  splitVariant,
  type AuditContext,
} from "./map-audit.ts";

const ctx: AuditContext = await buildAuditContext();

test("extractTokens reads attributes, bags, and class expressions", () => {
  const tokens = extractTokens(
    `<div class="a b"><button class={ok ? "c" : "d"}>x</button></div>`,
    ".tsx",
  );
  deepStrictEqual([...tokens].sort(), ["a", "b", "c", "d"]);
  deepStrictEqual(extractTokens(`{...m.Root({ base: "e f" })}`, ".tsx"), ["e", "f"]);
  deepStrictEqual(extractTokens(`const X = "g h";\nconst Y = ["i"];`, ".tsx"), ["g", "h"]);
});

test("splitVariant splits colons outside brackets", () => {
  deepStrictEqual(splitVariant("hover:bg-primary"), { prefixes: ["hover"], base: "bg-primary" });
  deepStrictEqual(splitVariant("aria-[x]:y"), { prefixes: ["aria-[x]"], base: "y" });
  deepStrictEqual(splitVariant("[--v:1]"), { prefixes: [], base: "[--v:1]" });
  deepStrictEqual(splitVariant("sm:hover:c"), { prefixes: ["sm", "hover"], base: "c" });
});

test("shortcuts resolve to pattern calls", async () => {
  const row = await classifyToken("stack-sm", ctx);
  deepStrictEqual(row.status, "ok");
  assert.ok(row.detail.includes("Stack("), "names the pattern");
  assert.ok(row.detail.includes("tokens.spacing[2]"), "names the gap token");
});

test("s-scale resolves to verify-or-replicate", async () => {
  const row = await classifyToken("s-sm", ctx);
  deepStrictEqual(row.status, "rewrite");
  assert.ok(row.detail.includes("replicate"), "names the procedure");
});

test("type utilities resolve to textStyle or missing composites", async () => {
  const row = await classifyToken("type-body", ctx);
  deepStrictEqual(row.status, "rewrite");
  assert.ok(row.detail.includes('textStyle: "body"'), "names the composite");
  const gone = await classifyToken("type-nope-not-real", ctx);
  deepStrictEqual(gone.status, "missing");
});

test("divide, icons, and animations resolve by rule", async () => {
  deepStrictEqual((await classifyToken("divide-x-2", ctx)).status, "rewrite");
  deepStrictEqual((await classifyToken("i-lucide-home", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("animate-spin", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("animate-bogus", ctx)).status, "missing");
});

test("prefixes resolve to states, rewrites, or gaps", async () => {
  deepStrictEqual((await classifyToken("hover:flex", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("first:block", ctx)).status, "ok");
  const aria = await classifyToken("aria-pressed:bg-surface", ctx);
  deepStrictEqual(aria.status, "rewrite");
  const focus = await classifyToken("focus:outline-none", ctx);
  deepStrictEqual(focus.status, "rewrite");
  assert.ok(focus.detail.includes("focusVisible"), "names the state");
  deepStrictEqual((await classifyToken("odd:block", ctx)).status, "missing");
});

test("utilities resolve against props, vars, and spellings", async () => {
  deepStrictEqual((await classifyToken("flex", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("mx-auto", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("truncate", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("w-[2px]", ctx)).status, "ok");
  const dead = await classifyToken("bogus-token-xyz", ctx);
  deepStrictEqual(dead.status, "missing");
});

test("contextual selectors are reported separately", async () => {
  const row = await classifyToken("flex", ctx);
  deepStrictEqual(row.status, "ok");
  assert.ok((row.contextual ?? []).length > 0, "contextual selectors listed");
  assert.ok(row.contextual?.some((s) => s.includes("label")), "comment-led block parsed");
  assert.ok(row.detail.includes("display"), "own rule names display");
});

test("property rules and logical sides resolve", async () => {
  deepStrictEqual((await classifyToken("tabular-nums", ctx)).status, "ok");
  deepStrictEqual((await classifyToken("border-e", ctx)).status, "ok");
});

test("primitives resolve to calls and dead tones to verification", async () => {
  const badge = await classifyToken("badge-success", ctx);
  deepStrictEqual(badge.status, "rewrite");
  assert.ok(badge.detail.includes("badge"), "names the primitive");
  const tone = await classifyToken("secondary", ctx);
  deepStrictEqual(tone.status, "missing");
});
