import { test } from "bun:test";
import { deepStrictEqual, equal } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { attachDrawer } from "./drawer.controller-def.ts";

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

function mount(): { el: HTMLElement; panel: HTMLDialogElement } {
  const wrap = document.createElement("div");
  wrap.innerHTML =
    `<div id="drw"><button id="t">open</button><dialog id="p"><h2 id="title">Delete?</h2></dialog></div>`;
  const el = wrap.firstElementChild as HTMLElement;
  const panel = el.querySelector("#p") as HTMLDialogElement;
  panel.showModal = (): void => {
    panel.open = true;
  };
  panel.show = (): void => {
    panel.open = true;
  };
  panel.close = (): void => {
    if (!panel.open) return;
    panel.open = false;
    panel.dispatchEvent(new CustomEvent("close", { bubbles: true }));
  };
  document.body.appendChild(el);
  return { el, panel };
}

test("show opens the dialog and reports open", () => {
  const { el, panel } = mount();
  const api = attachDrawer(el);
  api.show();
  equal(api.open, true);
  equal(panel.open, true);
  el.remove();
});

test("hide closes the dialog and reports closed", () => {
  const { el, panel } = mount();
  const api = attachDrawer(el);
  api.show();
  api.hide();
  equal(api.open, false);
  equal(panel.open, false);
  el.remove();
});

test("the native close (Escape) syncs state and reports once", () => {
  const { el, panel } = mount();
  const seen: boolean[] = [];
  el.addEventListener("open-change", (event) => {
    seen.push((event as CustomEvent).detail.open);
  });
  const api = attachDrawer(el);
  api.show();
  panel.close();
  equal(api.open, false);
  deepStrictEqual(seen, [true, false]);
  el.remove();
});

test("content is labelled by the title part and modal", () => {
  const { el } = mount();
  const api = attachDrawer(el);
  const content = api.Content();
  const title = api.Title();
  equal(content["aria-labelledby"], title["id"]);
  equal(content["aria-modal"], "true");
  el.remove();
});

test("trigger advertises the dialog and its expanded state", () => {
  const { el } = mount();
  const api = attachDrawer(el);
  const trigger = api.Trigger();
  equal(trigger["aria-haspopup"], "dialog");
  equal(trigger["aria-expanded"], false);
  api.show();
  equal(api.Trigger()["aria-expanded"], true);
  el.remove();
});

test("a backdrop click closes, an inner click does not", () => {
  const { el, panel } = mount();
  const api = attachDrawer(el);
  api.show();
  panel.dispatchEvent(new CustomEvent("click", { bubbles: true }));
  equal(api.open, false);
  api.show();
  const heading = panel.querySelector("h2") as HTMLElement;
  heading.dispatchEvent(new CustomEvent("click", { bubbles: true }));
  equal(api.open, true);
  el.remove();
});

test("the close bag hides the dialog", () => {
  const { el } = mount();
  const api = attachDrawer(el);
  api.show();
  const bag = api.Close() as { onClick?: () => void };
  bag.onClick?.();
  equal(api.open, false);
  el.remove();
});

test("attach before the panel exists still opens it once appended", () => {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const api = attachDrawer(el);
  const panel = document.createElement("dialog") as HTMLDialogElement;
  panel.showModal = (): void => {
    panel.open = true;
  };
  el.appendChild(panel);
  api.show();
  equal(panel.open, true);
  equal(api.open, true);
  el.remove();
});
