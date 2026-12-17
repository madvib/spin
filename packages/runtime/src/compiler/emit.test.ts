import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { parse } from "@spinjs/spin";
import { emit } from "./emit.ts";

test("emit spread produces bindSpread with scopeExpr rewrite", () => {
  const ir = parse(`<div {...tabs.getX(row)}></div>`);
  const { js } = emit(ir);
  assert(js.includes("bindSpread("));
  // A consume name reads through values, exactly like a scope prop.
  const scopeRead = "values.tabs.getX(values.row)";
  assert(js.includes(scopeRead));
});

test("arrow parameters in expressions are not rewritten to scope reads", () => {
  const ir = parse(`<div>{items.filter((r) => r.ok).length}</div>`);
  const { js } = emit(ir);
  assert(js.includes("(r) => r.ok"));
  deepStrictEqual(js.includes("values.r"), false);
  assert(js.includes("values.items.filter"));
});

test("emit for-template produces balanced bindFor without .sync wrapper", () => {
  const ir = parse(
    `<template for={items} as={row}><span>{row.name}</span></template>`,
  );
  const { js } = emit(ir);
  assert(js.includes("bindFor("));
  const itemsFn = "items: () => ((values.items) ?? [])";
  assert(js.includes(itemsFn));
  const renderFn = "render: (item, i) => {";
  assert(js.includes(renderFn));
  assert(js.includes("let row = item;"));
  const updateRow = "update(item) { row = item;";
  assert(js.includes(updateRow));
  deepStrictEqual(js.includes(".sync"), false);
  // Regression: template-literal brace-eat — braces in expressions preserved
  assert(js.includes("values.items"));
});

test("row binding avoids render-param shadow inside for-template", () => {
  const ir = parse(
    `<template for={items} as={row}><span>{row.name}</span></template>`,
  );
  const { js } = emit(ir);
  // Inside render, `row` is the local item param, NOT values.row
  assert(js.includes("let row = item;"));
  const updateRow = "update(item) { row = item;";
  assert(js.includes(updateRow));
  // The text expression uses bare `row.name`, not `values.row.name`
  assert(js.includes("row.name"));
  deepStrictEqual(js.includes("values.row.name"), false);
});

test("object-literal keys survive scopeExpr (carousel index)", () => {
  const ir = parse(
    `<template for={items} as={row}><div {...carousel.Item({ index: i })}></div></template>`,
  );
  const { js } = emit(ir);
  // `index` stays a key, `i` stays the row position — neither becomes values.*
  const itemProps = "Item({ index: i })";
  assert(js.includes(itemProps));
});

test("emit binds an attribute to a typed state read", () => {
  const ir = parse(`<div data-mode={slider.state}></div>`);
  const { js } = emit(ir);
  assert(js.includes(`bindAttr(`));
  assert(js.includes(`"data-mode"`));
  // The consume name reads through values, exactly like a scope prop.
  assert(js.includes("values.slider.state"));
});

test("emit binds a class to a state read", () => {
  const ir = parse(
    `<div class={"bg-surface" + (slider.dragging ? " scale-110" : "")}></div>`,
  );
  const { js } = emit(ir);
  assert(js.includes(`"class"`));
  assert(js.includes("values.slider.dragging"));
});

test("emit leaves a static handler's own params unscoped", () => {
  const ir = parse(
    `<select on:change={(event) => machine.setPage(event.target.value)}></select>`,
  );
  const { js } = emit(ir);
  assert(
    js.includes("(event) => values.machine.setPage(event.target.value)"),
    "the event param stays a param; only machine reads through values",
  );
});

test("emit evaluates a slot name inside a for-template", () => {
  const ir = parse(
    `<template for={machine.getItems()} as={row}><slot name={row.id}></slot></template>`,
  );
  const { js } = emit(ir);
  // The row id selects the group per render — a statically read name would
  // assign every row the default group and no panel would fill.
  assert(js.includes('placeSlot('));
  assert(js.includes('String((row.id) ?? "")'));
  deepStrictEqual(js.includes('.get("")'), false);
});

test("emit keeps a static slot name a literal lookup", () => {
  const ir = parse(`<slot name="primary"></slot>`);
  const { js } = emit(ir);
  assert(js.includes('.get("primary")'));
});

test("emit reports unknown template names while preserving imports and arrow parameters", () => {
  const ir = parse(
    `<template for={items} as={row}><span>{formatDate(row.date)} {items.filter((item) => item.ok)} {docment.title} {document.title} {globalThis.document.title} {Promise.resolve(1)} {Reflect.get({}, "x")} {new Proxy({}, {})}</span></template>`,
  );
  const { js, diagnostics } = emit(ir, ["items", "formatDate"]);
  deepStrictEqual(
    diagnostics.map((entry) => entry.name),
    ["docment", "document", "globalThis", "Promise", "Reflect", "Proxy"],
  );
  assert(js.includes("values.formatDate(row.date)"));
  assert(js.includes("values.items.filter((item) => item.ok)"));
});

test("typed and destructured arrow params, as assertions, and regex literals stay valid", () => {
  const ir = parse(
    `<p>{value as string} {items.map((item: Row) => item.label).join(",")} {items.map(({ label }: Row) => label).join(",")} {items.filter((item) => /a(b|c)/.test(item)).length}</p>`,
  );
  const { js, diagnostics } = emit(ir, ["value", "items"]);
  deepStrictEqual(diagnostics, []);
  assert(js.includes("values.value as string"), js);
  assert(js.includes("(item: Row) => item.label"), js);
  assert(js.includes("({ label }: Row) => label"), js);
  assert(js.includes("/a(b|c)/.test(item)"), js);
  assert(!js.includes("values.Row"), js);
  assert(!js.includes("values.label"), js);
});

test("real unknown names remain diagnosed beside typed formulas and regex literals", () => {
  const ir = parse(
    `<p>{value as string} {items.map((item: Row) => item.label + missing).join(",")} {items.filter((item) => /a(b|c)/.test(item) && typo).length}</p>`,
  );
  const { diagnostics } = emit(ir, ["value", "items"]);
  deepStrictEqual(diagnostics.map((entry) => entry.name).sort(), ["missing", "typo"]);
});
