import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { bindSpread, scope } from "@spinjs/components/runtime";
import { attachTooltip, tooltip } from "./tooltip.controller-def.ts";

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

function mount(attrs: string): { el: HTMLElement } {
  const wrap = document.createElement("div");
  wrap.innerHTML =
    `<div id="tt" ${attrs}><button id="t">trigger</button><div id="p" popover>tip</div></div>`;
  const el = wrap.firstElementChild as HTMLElement;
  const panel = el.querySelector("#p") as HTMLElement & {
    showPopover(): void;
    hidePopover(): void;
    matches(selector: string): boolean;
  };
  const stub: PopoverStub = { open: false };
  const nativeMatches = panel.matches.bind(panel);
  panel.matches = ((selector: string): boolean =>
    selector === ":popover-open" ? stub.open : nativeMatches(selector)) as typeof panel.matches;
  const fireToggle = (newState: string): void => {
    const before = new CustomEvent("beforetoggle", { bubbles: true });
    (before as unknown as { newState: string }).newState = newState;
    panel.dispatchEvent(before);
    stub.open = newState === "open";
    const event = new CustomEvent("toggle", { bubbles: true });
    (event as unknown as { newState: string }).newState = newState;
    panel.dispatchEvent(event);
  };
  panel.showPopover = (): void => {
    if (stub.open) return;
    fireToggle("open");
  };
  panel.hidePopover = (): void => {
    if (!stub.open) return;
    fireToggle("closed");
  };
  document.body.appendChild(el);
  return { el };
}

test("show opens the tip and reports open", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  api.show();
  deepStrictEqual(api.open, true);
  el.remove();
});

test("hide closes the tip and reports closed", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  api.show();
  api.hide();
  deepStrictEqual(api.open, false);
  el.remove();
});

test("the toggle reports through open-change", () => {
  const { el } = mount("");
  const seen: boolean[] = [];
  el.addEventListener("open-change", (event) => {
    seen.push((event as CustomEvent).detail.open);
  });
  const api = attachTooltip(el);
  api.show();
  api.hide();
  deepStrictEqual(seen, [true, false]);
  el.remove();
});

test("the trigger describes itself through the panel", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const trigger = api.Trigger() as Record<string, unknown>;
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(trigger["aria-describedby"], content["id"]);
  el.remove();
});

test("the content is a tooltip", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(content["role"], "tooltip");
  el.remove();
});

test("placement reports the anchor's latest measure, not the seed", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const content = api.Content() as Record<string, unknown>;
  const anchor = content["use:anchor"] as {
    onGeometry(next: {
      x: number;
      y: number;
      w: number;
      h: number;
      placement: "top" | "bottom" | "left" | "right";
    }): void;
  };
  anchor.onGeometry({ x: 10, y: 20, w: 81, h: 24, placement: "top" });
  const fresh = api.Content() as Record<string, unknown>;
  deepStrictEqual(fresh["data-placement"], "top");
  deepStrictEqual(content["data-placement"], "top");
  el.remove();
});

test("the content keeps its intrinsic width off a typed gap from the actual trigger", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const triggerEl = el.querySelector("#t") as HTMLElement;
  triggerEl.setAttribute("data-part", "trigger");
  const content = api.Content() as Record<string, unknown>;
  const anchor = content["use:anchor"] as {
    offset: number;
    matchWidth: boolean;
    anchor(): Element | null;
  };
  deepStrictEqual(anchor.offset, 8);
  deepStrictEqual(anchor.matchWidth, false);
  deepStrictEqual(anchor.anchor(), triggerEl);
  const style = content["style"] as Record<string, string>;
  deepStrictEqual("minWidth" in style, false);
  el.remove();
});

test("setPlacement feeds the anchor's next measure", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  api.setPlacement("left");
  const content = api.Content() as Record<string, unknown>;
  const anchor = content["use:anchor"] as Record<string, unknown>;
  deepStrictEqual(anchor["placement"], "left");
  el.remove();
});

test("beforetoggle moves the trigger state before the native popover closes", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const trigger = el.querySelector("#t")!;
  const panel = el.querySelector("#p")!;
  const owner = scope();
  try {
    owner.run(() => {
      bindSpread(trigger, () => api.Trigger());
      api.show();
      deepStrictEqual(trigger.getAttribute("data-state"), "open");
      const before = new CustomEvent("beforetoggle", { bubbles: true });
      (before as unknown as { newState: string }).newState = "closed";
      panel.dispatchEvent(before);
      deepStrictEqual(trigger.getAttribute("data-state"), "closed");
    });
  } finally {
    owner.dispose();
    el.remove();
  }
});

test("a canceled beforetoggle restores closed state and allows a later open", async () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const trigger = el.querySelector("#t")!;
  const panel = el.querySelector("#p")!;
  const seen: boolean[] = [];
  const cancel = (event: Event): void => event.preventDefault();
  el.addEventListener("open-change", (event) => {
    seen.push((event as CustomEvent).detail.open);
  });
  panel.addEventListener("beforetoggle", cancel);
  const owner = scope();
  try {
    await owner.run(async () => {
      bindSpread(trigger, () => api.Trigger());
      const before = new CustomEvent("beforetoggle", {
        bubbles: true,
        cancelable: true,
      });
      (before as unknown as { newState: string }).newState = "open";
      panel.dispatchEvent(before);
      await Promise.resolve();
      deepStrictEqual(api.open, false);
      deepStrictEqual(trigger.getAttribute("data-state"), "closed");
      panel.removeEventListener("beforetoggle", cancel);
      api.show();
      deepStrictEqual(api.open, true);
      deepStrictEqual(seen, [true, false, true]);
    });
  } finally {
    owner.dispose();
    el.remove();
  }
});

test("Trigger and Content parts resolve styles reactively and preserve data-placement getter", () => {
  const { el } = mount("");
  const api = attachTooltip(el);
  const triggerEl = el.querySelector("#t")!;
  const panelEl = el.querySelector("#p")!;
  const owner = scope();
  try {
    owner.run(() => {
      bindSpread(triggerEl, () => api.Trigger({ base: "button-secondary", open: "bg-surface-raised" }));
      const contentBag = api.Content({ base: "fixed", open: "opacity-100", closed: "opacity-0" });
      deepStrictEqual(contentBag["class"], "fixed opacity-0");

      const anchor = contentBag["use:anchor"] as {
        onGeometry(next: { x: number; y: number; w: number; h: number; placement: "top" | "bottom" | "left" | "right" }): void;
      };
      anchor.onGeometry({ x: 1, y: 2, w: 30, h: 12, placement: "top" });
      deepStrictEqual(contentBag["data-placement"], "top");

      bindSpread(panelEl, () => api.Content({ base: "fixed", open: "opacity-100", closed: "opacity-0" }));
      api.show();
      deepStrictEqual(triggerEl.getAttribute("class"), "button-secondary bg-surface-raised");
      deepStrictEqual(panelEl.getAttribute("class"), "fixed opacity-100");
      deepStrictEqual(tooltip.manifest.parts, ["trigger", "content"]);
    });
  } finally {
    owner.dispose();
    el.remove();
  }
});
