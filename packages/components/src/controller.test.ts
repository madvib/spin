import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import {
  bindActionProps,
  bindAttr,
  bindFor,
  bindSpread,
  bindText,
  controllerView,
  define,
  effect,
  on,
  own,
  projectSlots,
  provideController,
  runAction,
  signal,
  text,
  uniqueId,
  type SpinController,
} from "@spinjs/components/runtime";
import { transformMarkup } from "./compiler/transform.ts";
import { select } from "./select/select.presentation.ts";
import { spinController } from "./controller.ts";
import { useSpinController as useReactSpinController } from "./react/react.ts";
import { useSpinController as useVueSpinController } from "./vue/vue.ts";
import { spinController as createSvelteSpinController } from "./svelte/svelte.ts";
import { useSpinController as useSolidSpinController } from "./solid/solid.ts";

const win = parseHTML(
  "<!doctype html><html><body></body></html>",
) as unknown as Record<string, Record<string, unknown>>;
const windowRecord = win as unknown as {
  document: Document;
  customElements: CustomElementRegistry;
  HTMLElement: typeof HTMLElement;
  Element: typeof Element;
  Node: typeof Node;
  CustomEvent: typeof CustomEvent;
  Event: typeof Event;
};
declare const globalThis: Record<string, unknown>;
globalThis.document = windowRecord.document;
globalThis.customElements = windowRecord.customElements;
globalThis.HTMLElement = windowRecord.HTMLElement;
globalThis.Element = windowRecord.Element;
globalThis.Node = windowRecord.Node;
globalThis.CustomEvent = windowRecord.CustomEvent;
globalThis.Event = windowRecord.Event;

/**
 * The handle is available the moment the host holds the element — `ref`
 * feeds resolution, so commands and state work once the component's
 * controller registers. Before then commands are safe no-ops and unknown
 * state reads `undefined`. Props and events live on the element itself,
 * with no handle in between.
 */

function element(): Element {
  return document.createElement("div");
}

test("spinController commands no-op and state reads undefined before connect", () => {
  const el = element();
  const ctl = spinController<{ show(): void }, { open: () => boolean }>(el);
  ctl.commands.show();
  deepStrictEqual(ctl.state.open(), undefined);
  deepStrictEqual(Object.keys(ctl.commands).length, 0);
  deepStrictEqual(Object.keys(ctl.state).length, 0);
});

test("spinController resolves commands and state once provided", () => {
  const el = element();
  const ctl = spinController<{ show(): void }, { open: () => boolean }>(el);
  let open = false;
  const controller: SpinController = {
    commands: {
      show: () => {
        open = true;
      },
    },
    state: { open: () => open },
  };
  provideController(el, () => controller);
  deepStrictEqual(typeof ctl.commands.show, "function");
  ctl.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(ctl.state.open(), true);
});

test("spinController with a handle resolves the ancestor's provided controller", () => {
  const parent = element();
  const child = element();
  (parent as unknown as { appendChild(c: Element): void }).appendChild(child);
  const handle = {};
  let open = false;
  provideController(
    parent,
    () => ({
      commands: {
        show: () => {
          open = true;
        },
      },
      state: { open: () => open },
    }),
    handle,
  );
  const ctl = spinController<{ show(): void }, { open: () => boolean }>(
    child,
    handle,
  );
  ctl.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(ctl.state.open(), true);
});

test("spinController follows ref set after creation", () => {
  const el = element();
  const ctl = spinController<{ show(): void }, { open: () => boolean }>(
    undefined,
  );
  let open = false;
  provideController(el, () => ({
    commands: { show: () => { open = true; } },
    state: { open: () => open },
  }));
  ctl.ref(el);
  ctl.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(ctl.state.open(), true);
});

test("solid useSpinController returns a callable non-nullable handle", () => {
  const el = element();
  let open = false;
  provideController(el, () => ({
    commands: {
      show: () => {
        open = true;
      },
    },
    state: { open: () => open },
  }));
  const ctl = useSolidSpinController<{ show(): void }, { open: () => boolean }>(
    () => el,
  );
  ctl().commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(ctl().state.open(), true);
  ctl.commands.show();
  deepStrictEqual(ctl.state.open(), true);
});

test("vue useSpinController reads the element ref and resolves commands", () => {
  const el = element();
  let open = false;
  provideController(el, () => ({
    commands: {
      show: () => {
        open = true;
      },
    },
    state: { open: () => open },
  }));
  const vue = useVueSpinController<{ show(): void }, { open: () => boolean }>({
    value: el,
  });
  vue.current.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(vue.current.state.open(), true);
});

test("react useSpinController reads the ref object and resolves commands", () => {
  const el = element();
  let open = false;
  provideController(el, () => ({
    commands: {
      show: () => {
        open = true;
      },
    },
    state: { open: () => open },
  }));
  const ctl = useReactSpinController<{ show(): void }, { open: () => boolean }>({
    current: el,
  });
  ctl.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(ctl.state.open(), true);
});

test("svelte spinController action attaches the element and store reads the handle", () => {
  const el = element();
  let open = false;
  provideController(el, () => ({
    commands: {
      show: () => {
        open = true;
      },
    },
    state: { open: () => open },
  }));
  const svelte = createSvelteSpinController<{ show(): void }, { open: () => boolean }>();
  const seen: (typeof svelte.ctl)[] = [];
  const unsub = svelte.subscribe((ctl) => seen.push(ctl));
  const { destroy } = svelte.action(el);
  svelte.ctl.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(seen.length >= 2, true);
  deepStrictEqual(seen.every((ctl) => ctl === svelte.ctl), true);
  destroy();
  open = false;
  svelte.ctl.commands.show();
  deepStrictEqual(open, false);
  unsub();
});

test("spinController subscribe re-runs on state moves and stops after dispose", async () => {
  const el = element();
  const open = signal(false);
  provideController(el, () => ({
    commands: {},
    state: { open: () => open() },
  }));
  const ctl = spinController(el);
  let runs = 0;
  const stop = ctl.subscribe(() => runs++);
  deepStrictEqual(runs, 0);
  open(true);
  await Promise.resolve();
  deepStrictEqual(runs, 1);
  stop();
  open(false);
  await Promise.resolve();
  deepStrictEqual(runs, 1);
});

test("a compiled select observes HTML attributes and dispatches CustomEvents with no handle", () => {
  const RUNTIME = {
    define,
    own,
    runAction,
    on,
    bindAttr,
    bindText,
    bindFor,
    text,
    bindActionProps,
    bindSpread,
    projectSlots,
    signal,
    effect,
    controllerView,
    provideController,
    uniqueId,
  };
  const SOURCE = `<script lang="ts">
import { select } from "@spinjs/components/select";
const ctl = select({ items: [{ value: "bun", label: "bun" }, { value: "npm", label: "npm" }] });
</script>
<div {...ctl.getRootProps()}>
  <button {...ctl.getTriggerProps()}>{ctl.valueAsString}</button>
  <template for={ctl.getRows()} as={row}>
    <div {...ctl.getItemProps(row)}>{row.label}</div>
  </template>
</div>`;
  const tag = "app-select";
  const id = `/virtual/${tag}.spin?spin-component`;
  const code = transformMarkup(SOURCE, { id, tag, actions: { imports: "", entries: [] } });
  deepStrictEqual(code.includes("attributes: Object.assign"), true);
  const generated = code
    .replace(/^import .*$/gm, "")
    .replace(/^export default .*$/m, "")
    .replace("export function create", "function create");
  const names = [...Object.keys(RUNTIME), "select"];
  const args: unknown[] = [...Object.values(RUNTIME), select];
  new Function(...names, generated)(...args);

  const el = document.createElement(tag) as HTMLElement & Record<string, unknown>;
  el.setAttribute("value", "bun");
  el.setAttribute("disabled", "");
  el.setAttribute("close-on-select", "false");
  const details: unknown[] = [];
  el.addEventListener("value-change", (event) => {
    const custom = event as CustomEvent;
    details.push(custom.detail);
  });
  document.body.appendChild(el);

  deepStrictEqual(el["closeOnSelect"], false);
  deepStrictEqual(el["value"], "bun");
  const trigger = el.querySelector("button") as HTMLElement | null;
  deepStrictEqual(trigger?.textContent?.includes("bun"), true);
  deepStrictEqual(el["disabled"], true);
  deepStrictEqual(trigger?.hasAttribute("disabled"), true);
  el.removeAttribute("disabled");
  deepStrictEqual(el["disabled"], false);
  deepStrictEqual(trigger?.hasAttribute("disabled"), false);

  trigger?.dispatchEvent(new Event("click", { bubbles: true }));
  const root = el.querySelector("div") as HTMLElement | null;
  deepStrictEqual(root?.getAttribute("data-state"), "open");

  const items = [...el.querySelectorAll("div")].filter((node) => node.textContent === "npm");
  deepStrictEqual(items.length, 1);
  items[0]?.dispatchEvent(new Event("click", { bubbles: true }));
  deepStrictEqual(details.length, 1);
  const first = details[0] as { value: readonly string[] };
  deepStrictEqual(first.value.includes("npm"), true);
  deepStrictEqual(root?.getAttribute("data-state"), "open");

  el.remove();
});
