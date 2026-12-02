import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { parse } from "../syntax/index.ts";
import { emit } from "@spinjs/components/compiler";

/**
 * `show={expr}` is structural: it never reaches the DOM, and the element
 * mounts only while the expression holds. The typed contract supplies the
 * condition (`show={treeView.isBranch(row)}`), so styling never re-parses
 * machine state out of `data-*` strings.
 */
test("show parses to the IR, not to an attribute", () => {
  const ir = parse(`<div><span show={ok}>x</span></div>`);
  const div = ir.nodes[0];
  assert(div !== undefined && div.kind === "element");
  if (div.kind !== "element") return;
  const span = div.children[0];
  assert(span !== undefined && span.kind === "element");
  if (span.kind !== "element") return;
  deepStrictEqual(span.show, "ok");
  assert(
    span.attrs.every((a) => a.name !== "show"),
    "show never reaches the DOM",
  );
});

test("show emits a bindIf branch driven by the expression", () => {
  const ir = parse(`<div><span show={ok}>x</span></div>`);
  const { js } = emit(ir);
  assert(js.includes("bindIf"), "renders through bindIf");
  assert(
    js.includes("test: () => ((values.ok) ? 0 : 1)"),
    "the show expression becomes the bindIf test",
  );
});

test("static show is a diagnostic, not a silent pass", () => {
  let threw = false;
  try {
    parse(`<div><span show="true">x</span></div>`);
  } catch {
    threw = true;
  }
  assert(threw, "static show fails parse");
});
