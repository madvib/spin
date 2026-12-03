import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { bindSpread, scope } from "@spinjs/components/runtime";
import { attachHoverCard, hoverCard } from "./hover-card.controller-def.ts";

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

function mount(attrs: string): { el: HTMLElement; panel: HTMLElement; stub: PopoverStub } {
  const wrap = document.createElement("div");
  wrap.innerHTML =
    `<div id="hc" ${attrs}><span id="t">trigger</span><div id="p" popover>card</div></div>`;
  const el = wrap.firstElementChild as HTMLElement;
  const panel = el.querySelector("#p") as HTMLElement & {
    showPopover(): void;
    hidePopover(): void;
    matches(selector: string): boolean;
  };
  // linkedom has no top layer: a boolean carries the open flag, the way the
  // browser's :popover-open does, and show/hide fire the toggle event the
  // attach listens for.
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
  document.body.appendChild(el);
  return { el, panel, stub };
}

test("show opens the card and reports open", () => {
  const { el } = mount("");
  const api = attachHoverCard(el);
  api.show();
  deepStrictEqual(api.open, true);
  el.remove();
});

test("hide closes the card and reports closed", () => {
  const { el } = mount("");
  const api = attachHoverCard(el);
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
  const api = attachHoverCard(el);
  api.show();
  api.hide();
  deepStrictEqual(seen, [true, false]);
  el.remove();
});

test("placement reports the anchor's latest measure, not the seed", () => {
  const { el } = mount("");
  const api = attachHoverCard(el);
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
  anchor.onGeometry({ x: 10, y: 20, w: 89, h: 32, placement: "top" });
  const fresh = api.Content() as Record<string, unknown>;
  deepStrictEqual(fresh["data-placement"], "top");
  const held = content["data-placement"];
  deepStrictEqual(held, "top");
  el.remove();
});

test("the trigger names the panel it describes", () => {
  const { el } = mount("");
  const api = attachHoverCard(el);
  const trigger = api.Trigger() as Record<string, unknown>;
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(trigger["aria-details"], content["id"]);
  deepStrictEqual(trigger["aria-haspopup"], "dialog");
  el.remove();
});

test("the content is a dialog", () => {
  const { el } = mount("");
  const api = attachHoverCard(el);
  const content = api.Content() as Record<string, unknown>;
  deepStrictEqual(content["role"], "dialog");
  el.remove();
});

test("setPlacement feeds the anchor's next measure", () => {
  const { el } = mount("");
  const api = attachHoverCard(el);
  api.setPlacement("top");
  const content = api.Content() as Record<string, unknown>;
  const anchor = content["use:anchor"] as Record<string, unknown>;
  deepStrictEqual(anchor["placement"], "top");
  el.remove();
});

test("a disabled card never opens", () => {
  const { el } = mount("disabled");
  const api = attachHoverCard(el);
  api.show();
  deepStrictEqual(api.open, false);
  const root = api.Root() as Record<string, unknown>;
  deepStrictEqual("use:hover-delay" in root, false);
  el.remove();
});

test("Root, Trigger, and Content parts resolve styles reactively with disabled and open variants", () => {
  const { el } = mount("disabled");
  const api = attachHoverCard(el);
  const rootBag = api.Root({ base: "inline-block", disabled: "opacity-50", open: "z-10" });
  deepStrictEqual(rootBag["class"], "inline-block opacity-50");

  const mounted = mount("");
  const live = attachHoverCard(mounted.el);
  const panelEl = mounted.panel;
  const owner = scope();
  try {
    owner.run(() => {
      bindSpread(panelEl, () => live.Content({ base: "fixed", open: "opacity-100", closed: "opacity-0" }));
      deepStrictEqual(panelEl.getAttribute("class"), "fixed opacity-0");

      live.show();
      deepStrictEqual(panelEl.getAttribute("class"), "fixed opacity-100");
      deepStrictEqual(hoverCard.manifest.parts, ["root", "trigger", "content"]);
    });
  } finally {
    owner.dispose();
    el.remove();
    mounted.el.remove();
  }
});
