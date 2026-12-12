import { test } from "bun:test";
import { deepStrictEqual, equal } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { attachSwitch } from "./switch.controller-def.ts";

const win = parseHTML("<!doctype html><html><body></body></html>") as unknown as Record<
  string,
  unknown
>;
declare const globalThis: Record<string, unknown>;
globalThis.document = win.document;
globalThis.CustomEvent = win.CustomEvent;
globalThis.HTMLElement = win.HTMLElement;
globalThis.Element = win.Element;

const document = win.document as Document;

function mount(attrs: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.innerHTML =
    `<div id="sw" ${attrs}><button id="c" role="switch"><span data-part="thumb"></span></button><input data-part="hidden" type="checkbox" /></div>`;
  const el = wrap.firstElementChild as HTMLElement;
  document.body.appendChild(el);
  return el;
}

test("toggle flips the checked state and reports it once per change", () => {
  const el = mount("");
  const seen: boolean[] = [];
  el.addEventListener("checked-change", (event) => {
    seen.push((event as CustomEvent).detail.checked);
  });
  const api = attachSwitch(el);
  equal(api.checked, false);
  api.toggle();
  equal(api.checked, true);
  api.toggle();
  equal(api.checked, false);
  deepStrictEqual(seen, [true, false]);
  el.remove();
});

test("the checked attribute seeds the initial state", () => {
  const el = mount(`checked="true"`);
  const api = attachSwitch(el);
  equal(api.checked, true);
  el.remove();
});

test("the control bag owns role=switch and mirrors aria-checked", () => {
  const el = mount("");
  const api = attachSwitch(el);
  const before = api.Control();
  equal(before["role"], "switch");
  equal(before["aria-checked"], false);
  api.setChecked(true);
  equal(api.Control()["aria-checked"], true);
  el.remove();
});

test("thumb and labels render from the same state", () => {
  const el = mount("");
  const api = attachSwitch(el);
  const offThumb = api.Thumb()["style"] as { transform: string };
  const offOn = api.OnLabel()["style"] as { opacity: number };
  const offOff = api.OffLabel()["style"] as { opacity: number };
  equal(offThumb.transform, "translateX(0)");
  equal(offOn.opacity, 0);
  equal(offOff.opacity, 1);
  api.setChecked(true);
  const onThumb = api.Thumb()["style"] as { transform: string };
  equal(onThumb.transform, "translateX(var(--switch-travel, 1.25rem))");
  equal((api.OnLabel()["style"] as { opacity: number }).opacity, 1);
  equal((api.OffLabel()["style"] as { opacity: number }).opacity, 0);
  el.remove();
});

test("the hidden bag syncs checked for form submission", () => {
  const el = mount("");
  const api = attachSwitch(el);
  equal(api.Hidden()["checked"], false);
  api.toggle();
  equal(api.Hidden()["checked"], true);
  el.remove();
});
