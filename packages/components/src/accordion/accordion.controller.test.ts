import { test } from "bun:test";
import { deepStrictEqual, equal } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { attachAccordion } from "./accordion.controller-def.ts";

const win = parseHTML("<!doctype html><html><body></body></html>") as unknown as Record<
  string,
  unknown
>;
declare const globalThis: Record<string, unknown>;
globalThis.document = win.document;
globalThis.CustomEvent = win.CustomEvent;
globalThis.HTMLElement = win.HTMLElement;
globalThis.Element = win.Element;
globalThis.KeyboardEvent = win.KeyboardEvent;

const document = win.document as Document;

function mount(attrs: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.innerHTML = `<div id="acc" ${attrs}></div>`;
  const el = wrap.firstElementChild as HTMLElement;
  document.body.appendChild(el);
  return el;
}

test("single mode keeps only the newest item open", () => {
  const el = mount("");
  const api = attachAccordion(el);
  deepStrictEqual(api.value, []);
  api.toggle("a");
  deepStrictEqual(api.value, ["a"]);
  api.toggle("b");
  deepStrictEqual(api.value, ["b"]);
  api.toggle("b");
  deepStrictEqual(api.value, []);
  el.remove();
});

test("multiple mode accumulates open items", () => {
  const el = mount("multiple");
  const api = attachAccordion(el);
  api.expand("a");
  api.expand("b");
  deepStrictEqual(api.value, ["a", "b"]);
  api.collapse("a");
  deepStrictEqual(api.value, ["b"]);
  el.remove();
});

test("default values seed the open set, disabled values stay closed", () => {
  const el = mount(`data-default-value="a,b" data-disabled-values="b"`);
  const api = attachAccordion(el);
  deepStrictEqual(api.value, ["a"]);
  api.toggle("b");
  deepStrictEqual(api.value, ["a"]);
  el.remove();
});

test("value-change reports each new open set once", () => {
  const el = mount("");
  const seen: string[][] = [];
  el.addEventListener("value-change", (event) => {
    seen.push([...(event as CustomEvent).detail.value]);
  });
  const api = attachAccordion(el);
  api.expand("a");
  api.expand("a");
  api.toggle("a");
  deepStrictEqual(seen, [["a"], []]);
  el.remove();
});

test("trigger and panel bags mirror the open state", () => {
  const el = mount("");
  const api = attachAccordion(el);
  equal(api.Trigger("a")["aria-expanded"], false);
  equal((api.Panel("a")["style"] as { gridTemplateRows: string }).gridTemplateRows, "0fr");
  api.expand("a");
  equal(api.Trigger("a")["aria-expanded"], true);
  equal(api.Trigger("a")["aria-controls"], api.Panel("a")["id"]);
  equal((api.Panel("a")["style"] as { gridTemplateRows: string }).gridTemplateRows, "1fr");
  equal((api.Chevron("a")["style"] as { transform: string }).transform, "rotate(180deg)");
  el.remove();
});

test("arrow keys move focus between enabled triggers", () => {
  const el = mount(`data-disabled-values="b"`);
  const focusLog: string[] = [];
  for (const value of ["a", "b", "c"]) {
    const button = document.createElement("button");
    button.setAttribute("data-part", "trigger");
    button.setAttribute("data-value", value);
    if (value === "b") button.setAttribute("disabled", "");
    (button as unknown as { focus: () => void }).focus = () => {
      focusLog.push(value);
    };
    el.appendChild(button);
  }
  attachAccordion(el);
  const first = el.querySelectorAll("button")[0] as unknown as { focus: () => void };
  first.focus();
  (document as unknown as { activeElement: unknown }).activeElement = el.querySelectorAll("button")[0];
  const event = new CustomEvent("keydown", { bubbles: true });
  (event as unknown as { key: string }).key = "ArrowDown";
  el.dispatchEvent(event);
  deepStrictEqual(focusLog, ["a", "c"]);
  el.remove();
});
