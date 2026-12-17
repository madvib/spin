import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parse } from "./parse.ts";

function textOf(src: string): string {
  const ir = parse(src);
  const node = ir.nodes[0];
  if (!node || node.kind !== "text") throw new Error("expected text node");
  return node.parts
    .filter((p) => p.kind === "static")
    .map((p) => (p.kind === "static" ? p.value : ""))
    .join("");
}

test("parse-entities: named entities decode in static text", () => {
  deepStrictEqual(textOf("a &amp; b"), "a & b");
  deepStrictEqual(textOf("&lt;tag&gt;"), "<tag>");
  deepStrictEqual(textOf("&quot;quoted&quot;"), '"quoted"');
  deepStrictEqual(textOf("&times;"), "\u00d7");
  deepStrictEqual(textOf("&mdash;"), "\u2014");
  deepStrictEqual(textOf("&ndash;"), "\u2013");
  deepStrictEqual(textOf("&hellip;"), "\u2026");
  deepStrictEqual(textOf("&copy;"), "\u00a9");
});

test("parse-entities: decimal numeric refs decode", () => {
  deepStrictEqual(textOf("&#39;"), "'");
  deepStrictEqual(textOf("&#65;"), "A");
  deepStrictEqual(textOf("&#169;"), "\u00a9");
});

test("parse-entities: hex numeric refs decode", () => {
  deepStrictEqual(textOf("&#x27;"), "'");
  deepStrictEqual(textOf("&#x41;"), "A");
  deepStrictEqual(textOf("&#xA9;"), "\u00a9");
  deepStrictEqual(textOf("&#Xa9;"), "\u00a9");
});

test("parse-entities: entities decode in expr-adjacent static segments", () => {
  const ir = parse("a &amp; {x} b &lt; c");
  const node = ir.nodes[0];
  if (!node || node.kind !== "text") throw new Error("expected text node");
  const statics = node.parts.filter((p) => p.kind === "static").map((
    p,
  ) => (p.kind === "static" ? p.value : ""));
  deepStrictEqual(statics, ["a & ", " b < c"]);
  const exprs = node.parts.filter((p) => p.kind === "expr").map((
    p,
  ) => (p.kind === "expr" ? p.expr : ""));
  deepStrictEqual(exprs, ["x"]);
});

test("parse-entities: unknown entities left as-is", () => {
  deepStrictEqual(textOf("&unknown;"), "&unknown;");
  deepStrictEqual(textOf("&amp"), "&amp");
});

test("parse-entities: invalid numeric refs left as-is", () => {
  deepStrictEqual(textOf("&#;"), "&#;");
  deepStrictEqual(textOf("&#x;"), "&#x;");
  deepStrictEqual(textOf("&#99999999;"), "&#99999999;");
});

test("parse-entities: plain text without ampersand unchanged", () => {
  deepStrictEqual(textOf("hello world"), "hello world");
});

test("spread parser respects escaped quotes and template literals inside spread args", () => {
  const ir = parse(`<div {...s.ClearTrigger("Say \\"}\\"", { base: \`flex gap-2\` })}></div>`);
  const node = ir.nodes[0];
  if (!node || node.kind !== "element") throw new Error("expected element");
  deepStrictEqual(node.spreads.length, 1);
  deepStrictEqual(
    node.spreads[0]?.expr,
    's.ClearTrigger("Say \\"}\\"", { base: `flex gap-2` })',
  );
});

test("HTML optional end tags close list items and paragraphs", () => {
  const ir = parse(`<ul><li>One\n<li style="color: red">Two</ul><p>After<div>Block</div>`);
  deepStrictEqual(
    ir.nodes.map((node) => (node.kind === "element" ? node.tag : node.kind)),
    ["ul", "p", "div"],
  );
  const list = ir.nodes[0];
  if (!list || list.kind !== "element") throw new Error("expected list");
  const items = list.children.filter((node) => node.kind === "element");
  deepStrictEqual(
    items.map((item) => item.tag),
    ["li", "li"],
  );
  const second = items[1];
  if (!second || second.kind !== "element") throw new Error("expected second item");
  const style = second.attrs[0];
  if (!style) throw new Error("expected style attribute");
  deepStrictEqual(style.name, "style");
  deepStrictEqual(style.value, { kind: "static", value: "color: red" });
});
