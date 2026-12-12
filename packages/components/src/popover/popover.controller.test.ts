import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { bindSpread, effect, scope } from "@spinjs/components/runtime";
import { attachPopover, popover } from "./popover.controller-def.ts";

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

interface PopoverStub {
  open: boolean;
}

function mount(): { el: HTMLElement; stub: PopoverStub } {
  const wrap = document.createElement("div");
  wrap.innerHTML =
    `<div id="po"><button id="t">trigger</button><div id="p" popover>card</div></div>`;
  const el = wrap.firstElementChild as HTMLElement;
  const panel = el.querySelector("#p") as HTMLElement & {
    showPopover(): void;
    hidePopover(): void;
    togglePopover(options?: boolean): boolean;
    matches(selector: string): boolean;
  };
  // linkedom has no top layer: a boolean carries the open flag, the way the
  // browser's :popover-open does, and show/hide/toggle fire the toggle event
  // the attach listens for, with newState on the event itself.
  const stub: PopoverStub = { open: false };
  const nativeMatches = panel.matches.bind(panel);
  panel.matches = ((selector: string): boolean =>
    selector === ":popover-open" ? stub.open : nativeMatches(selector)) as typeof panel.matches;
  const fireToggle = (newState: string): void => {
    const event = new CustomEvent("toggle", { bubbles: true });
    (event as unknown as { newState: string }).newState = newState;
    panel.dispatchEvent(event);
  };
  panel.showPopover = (): void => {
    stub.open = true;
    fireToggle("open");
  };
  panel.hidePopover = (): void => {
    stub.open = false;
    fireToggle("closed");
  };
  panel.togglePopover = (force?: boolean): boolean => {
    stub.open = force ?? !stub.open;
    fireToggle(stub.open ? "open" : "closed");
    return stub.open;
  };
  document.body.appendChild(el);
  return { el, stub };
}

test("show opens the panel and reports open", () => {
  const { el } = mount();
  const api = attachPopover(el);
  api.show();
  deepStrictEqual(api.open, true);
  el.remove();
});

test("hide closes the panel and reports closed", () => {
  const { el } = mount();
  const api = attachPopover(el);
  api.show();
  api.hide();
  deepStrictEqual(api.open, false);
  el.remove();
});

test("toggle flips the panel both ways", () => {
  const { el } = mount();
  const api = attachPopover(el);
  api.toggle();
  deepStrictEqual(api.open, true);
  api.toggle();
  deepStrictEqual(api.open, false);
  el.remove();
});

test("the toggle reports through open-change", () => {
  const { el } = mount();
  const seen: boolean[] = [];
  el.addEventListener("open-change", (event) => {
    seen.push((event as CustomEvent).detail.open);
  });
  const api = attachPopover(el);
  api.show();
  api.hide();
  deepStrictEqual(seen, [true, false]);
  el.remove();
});

test("the trigger targets and describes the panel", () => {
  const { el } = mount();
  const api = attachPopover(el);
  const trigger = api.Trigger() as Record<string, unknown>;
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(trigger["popovertarget"], content["id"]);
  deepStrictEqual(trigger["aria-details"], content["id"]);
  deepStrictEqual(trigger["aria-haspopup"], "dialog");
  el.remove();
});

test("the content is a dialog", () => {
  const { el } = mount();
  const api = attachPopover(el);
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(content["role"], "dialog");
  el.remove();
});

test("Trigger and Content parts update reactively on toggle via bindSpread and resolve styles", () => {
  const { el } = mount();
  const api = attachPopover(el);
  const triggerEl = el.querySelector("#t")!;
  const panelEl = el.querySelector("#p")!;

  const seenOpen: boolean[] = [];
  const owner = scope();
  try {
    owner.run(() => {
      effect(() => {
        seenOpen.push(api.open);
      });
      bindSpread(triggerEl, () =>
        api.Trigger({ base: "secondary", open: "bg-primary", closed: "bg-surface" }));
      bindSpread(panelEl, () =>
        api.Content({ base: "panel", open: "opacity-100", closed: "opacity-0" }));

      deepStrictEqual(triggerEl.getAttribute("class"), "secondary bg-surface");
      deepStrictEqual(panelEl.getAttribute("class"), "panel opacity-0");
      deepStrictEqual(triggerEl.getAttribute("data-state"), "closed");

      api.show();
      deepStrictEqual(triggerEl.getAttribute("class"), "secondary bg-primary");
      deepStrictEqual(panelEl.getAttribute("class"), "panel opacity-100");
      deepStrictEqual(triggerEl.getAttribute("data-state"), "open");
    });
  } finally {
    owner.dispose();
  }
  deepStrictEqual(seenOpen, [false, true]);
  deepStrictEqual(popover.manifest.parts, ["trigger", "content", "close"]);
  el.remove();
});

test("the content anchors to the actual trigger with a typed gap and intrinsic width", () => {
  const { el } = mount();
  const api = attachPopover(el);
  const triggerEl = el.querySelector("#t") as HTMLElement;
  triggerEl.setAttribute("data-part", "trigger");
  const content = api.Content() as Record<string, unknown>;
  const anchor = content["use:anchor"] as {
    placement: string;
    offset: number;
    matchWidth: boolean;
    anchor(): Element | null;
    onGeometry(next: {
      x: number;
      y: number;
      w: number;
      h: number;
      placement: "top" | "bottom" | "left" | "right";
    }): void;
  };
  deepStrictEqual(anchor.placement, "bottom");
  deepStrictEqual(anchor.offset, 8);
  deepStrictEqual(anchor.matchWidth, false);
  deepStrictEqual(anchor.anchor(), triggerEl);
  const style = content["style"] as Record<string, string>;
  deepStrictEqual("minWidth" in style, false);
  anchor.onGeometry({ x: 1, y: 2, w: 30, h: 12, placement: "top" });
  deepStrictEqual(api.Content()["data-placement"], "top");
  el.remove();
});

test("the close control targets the panel it dismisses", () => {
  const { el } = mount();
  const api = attachPopover(el);
  const close = api.Close() as Record<string, unknown>;
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(close["popovertarget"], content["id"]);
  deepStrictEqual(close["data-part"], "close");
  deepStrictEqual(close["type"], "button");
  el.remove();
});
