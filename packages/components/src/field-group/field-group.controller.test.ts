import { test } from "bun:test";
import { deepStrictEqual, equal } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { attachFieldGroup } from "./field-group.controller-def.ts";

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

function mount(inner: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.innerHTML = `<div id="fg">${inner}</div>`;
  const el = wrap.firstElementChild as HTMLElement;
  document.body.appendChild(el);
  return el;
}

test("the label points at the control and the control at the label", () => {
  const el = mount(
    `<label data-part="label">Email</label><input data-part="control" type="email" />`,
  );
  const api = attachFieldGroup(el);
  const label = api.Label();
  const control = api.Control();
  equal(label["htmlFor"], control["id"]);
  equal(control["aria-labelledby"], label["id"]);
  el.remove();
});

test("helper text describes the control", () => {
  const el = mount(
    `<label data-part="label">Email</label><input data-part="control" type="email" /><p data-part="helper">We never share your email.</p>`,
  );
  const api = attachFieldGroup(el);
  equal(api.Control()["aria-describedby"], api.Helper()["id"]);
  equal(api.invalid, false);
  el.remove();
});

test("an error part describes the control and marks it invalid", () => {
  const el = mount(
    `<label data-part="label">Email</label><input data-part="control" type="email" /><p data-part="helper">We never share your email.</p><p data-part="error">Enter a valid email address.</p>`,
  );
  const api = attachFieldGroup(el);
  const control = api.Control();
  equal(api.invalid, true);
  equal(control["aria-invalid"], "true");
  deepStrictEqual(
    String(control["aria-describedby"]).split(" "),
    [api.Helper()["id"], api.Error()["id"]],
  );
  el.remove();
});

test("icon and action carry the markers the control padding matches", () => {
  const el = mount(
    `<span data-part="icon"></span><input data-part="control" type="email" /><span data-part="action"></span>`,
  );
  const api = attachFieldGroup(el);
  equal(api.Icon()["data-icon"], "");
  equal(api.Action()["data-action"], "");
  el.remove();
});

test("no helper and no error leaves describedby and invalid unset", () => {
  const el = mount(`<label data-part="label">Email</label><input data-part="control" type="email" />`);
  const api = attachFieldGroup(el);
  const control = api.Control();
  equal(control["aria-describedby"], undefined);
  equal(control["aria-invalid"], undefined);
  el.remove();
});
