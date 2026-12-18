import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { extractScript, stripScript } from "./script-block.ts";

test("extractScript finds the block", () => {
  const src = `<script lang="ts">\nconst x = 1;\n</script>\n<div></div>`;
  deepStrictEqual(extractScript(src), "\nconst x = 1;\n");
});

test("extractScript returns undefined without a block", () => {
  deepStrictEqual(extractScript(`<div></div>`), undefined);
});

test("stripScript keeps imports, types, and machine calls", () => {
  const body = `import { slider } from "../slider.machine.ts";
import type { SliderArgs } from "../slider.state.ts";
type Props = { value: number[] };
interface Ctx { v: number }
const ctl = slider({ value: [50] });`;
  const out = stripScript(body);
  deepStrictEqual(out.bindings, ["ctl"]);
  deepStrictEqual(out.stripped, []);
});

test("stripScript strips effects", () => {
  const body = `const ctl = slider({ value: [50] });
await load();
el.addEventListener("x", f);`;
  const out = stripScript(body);
  deepStrictEqual(out.bindings, ["ctl"]);
  deepStrictEqual(out.stripped.length, 2);
});

test("stripScript keeps style-factory consts as plain calls, not machine calls", () => {
  const body = `import { accordion } from "../accordion.machine.ts";
import { ui } from "@spinjs/spin";
const ctl = accordion();
const item = ui({ display: "flex" });`;
  const out = stripScript(body);
  deepStrictEqual(out.bindings, ["ctl", "item"]);
  deepStrictEqual(out.calls.map((c) => c.name), ["ctl"]);
  deepStrictEqual(out.plainCalls.map((c) => c.name), ["item"]);
  deepStrictEqual(out.plainCalls[0]?.factory, "ui");
});

test("stripScript treats package-subpath machine imports as machine calls", () => {
  const body = `import { combobox } from "@spinjs/spin/machines";
import { ui } from "@spinjs/spin";
const ctl = combobox();
const item = ui({ display: "flex" });`;
  const out = stripScript(body);
  deepStrictEqual(out.calls.map((c) => c.name), ["ctl"]);
  deepStrictEqual(out.plainCalls.map((c) => c.name), ["item"]);
});

test("stripScript reads a props declaration with interface types", () => {
  const body = `import { props } from "@spinjs/spin";
interface Props { items: Item[]; loading?: boolean; label: string }
const props = props<Props>({ items: [], loading: false, label: "Pick" });`;
  const out = stripScript(body);
  deepStrictEqual(out.propsDecl?.name, "props");
  deepStrictEqual(out.propsDecl?.typeName, "Props");
  deepStrictEqual(out.propsDecl?.fields, [
    { name: "items", type: "Item[]" },
    { name: "loading", type: "boolean" },
    { name: "label", type: "string" },
  ]);
  deepStrictEqual(out.calls, []);
  deepStrictEqual(out.plainCalls, []);
});

test("stripScript infers props fields from defaults without an interface", () => {
  const body = `const mine = props({ count: 1, label: "x", tags: [] });`;
  const out = stripScript(body);
  deepStrictEqual(out.propsDecl?.name, "mine");
  deepStrictEqual(out.propsDecl?.fields, [
    { name: "count", type: "number" },
    { name: "label", type: "string" },
    { name: "tags", type: "string[]" },
  ]);
});

test("stripScript keeps nested object member types intact", () => {
  const body = `const props = props<Props>({ items: [], label: "Pick" });
interface Props { items: { value: string; label: string }[]; label: string }`;
  const out = stripScript(body);
  deepStrictEqual(out.propsDecl?.fields, [
    { name: "items", type: "{ value: string; label: string }[]" },
    { name: "label", type: "string" },
  ]);
});

test("stripScript keeps multi-line imports, types, and machine calls with nested parens", () => {
  const body = `import {
  slider,
} from "../slider.machine.ts";
type Item = {
  readonly id: string;
  readonly label: string;
};
const ctl = slider({
  value: [20, 80],
  markers: [0, 50, 100],
});`;
  const out = stripScript(body);
  deepStrictEqual(out.bindings, ["ctl"]);
  deepStrictEqual(out.calls.length, 1);
  deepStrictEqual(out.calls[0]?.name, "ctl");
  deepStrictEqual(out.calls[0]?.factory, "slider");
  deepStrictEqual(
    out.calls[0]?.args,
    "{\n  value: [20, 80],\n  markers: [0, 50, 100],\n}",
  );
  deepStrictEqual(out.stripped, []);
});

test("stripScript collects value imports, never types", () => {
  const body = `import def, { a, b as c, type T } from "./m.ts";
import * as ns from "./n.ts";
import type { U } from "./u.ts";
import "./side.ts";
const ctl = slider({});`;
  deepStrictEqual(stripScript(body).imports, ["def", "a", "c", "ns"]);
});

test("stripScript records dropped statements with their script line numbers", () => {
  const body = `import { slider } from "./slider.machine.ts";
const items = [1, 2];
const ctl = slider({});`;
  const out = stripScript(body);
  deepStrictEqual(out.dropped, [{ line: 2, text: "const items = [1, 2];" }]);
  deepStrictEqual(out.stripped, ["const items = [1, 2];"]);
});

test("stripScript records local helper bindings apart from machines", () => {
  const body = `import { formatDate } from "./format.ts";
const label = formatDate(date);`;
  const out = stripScript(body);
  deepStrictEqual(out.calls, []);
  deepStrictEqual(out.plainCalls, []);
  deepStrictEqual(out.bindings, []);
  deepStrictEqual(
    out.helperCalls.map((call) => ({
      name: call.name,
      factory: call.factory,
      line: call.line,
      specifier: call.specifier,
    })),
    [{ name: "label", factory: "formatDate", line: 2, specifier: "./format.ts" }],
  );
});
