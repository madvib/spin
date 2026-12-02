import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import {
  ACTIONS,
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
import { spinController, type ControllerFor, type SpinControllerHandle } from "./controller.ts";

type _AssertNoPartBuilder = "Trigger" extends keyof ControllerFor<typeof select>["commands"] ? never : true;
type _AssertSetOpen = "setOpen" extends keyof ControllerFor<typeof select>["commands"] ? true : never;
const _noPartBuilder: _AssertNoPartBuilder = true;
const _hasSetOpen: _AssertSetOpen = true;
import { popover } from "./popover/popover.controller-def.ts";
import { useSpinController as useReactSpinController } from "./react/react.ts";
import { useSpinController as useVueSpinController } from "./vue/vue.ts";
import { spinController as createSvelteSpinController } from "./svelte/svelte.ts";
import { useSpinController as useSolidSpinController } from "./solid/solid.ts";

const win = parseHTML("<!doctype html><html><body></body></html>") as unknown as Record<
  string,
  Record<string, unknown>
>;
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
  const binding = spinController<{ show(): void }, { open: () => boolean }>(el);
  binding.commands.show();
  deepStrictEqual(binding.state.open(), undefined);
  deepStrictEqual(Object.keys(binding.commands).length, 0);
  deepStrictEqual(Object.keys(binding.state).length, 0);
});

test("spinController resolves commands and state once provided", () => {
  const el = element();
  const binding = spinController<{ show(): void }, { open: () => boolean }>(el);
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
  deepStrictEqual(typeof binding.commands.show, "function");
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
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
  const binding = spinController<{ show(): void }, { open: () => boolean }>(child, handle);
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
});

test("spinController follows ref set after creation", () => {
  const el = element();
  const binding = spinController<{ show(): void }, { open: () => boolean }>(undefined);
  let open = false;
  provideController(el, () => ({
    commands: {
      show: () => {
        open = true;
      },
    },
    state: { open: () => open },
  }));
  binding.ref(el);
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
});

test("solid useSpinController returns the direct binding", () => {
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
  const binding = useSolidSpinController<{ show(): void }, { open: () => boolean }>(() => el);
  deepStrictEqual(typeof binding, "object");
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
});

test("vue useSpinController returns the direct binding", () => {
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
  const binding = useVueSpinController<{ show(): void }, { open: () => boolean }>({
    value: el,
  });
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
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
  const binding = useReactSpinController<{ show(): void }, { open: () => boolean }>({
    current: el,
  });
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
});

test("svelte spinController store tracks a real select from mount through destroy", async () => {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const { api, dispose } = select.createBridge(
    () => ({
      items: [
        { value: "bun", label: "bun" },
        { value: "npm", label: "npm" },
      ],
    }),
    () => root,
    "svelte-lifecycle",
  );
  provideController(root, () => controllerView(api, ["setOpen"]));
  const store = createSvelteSpinController<
    { setOpen(open: boolean): void },
    { open: () => boolean }
  >();
  type Selection = SpinControllerHandle<{ setOpen(open: boolean): void }, { open: () => boolean }>;
  const delivered: Selection[] = [];
  const opens: Array<boolean | undefined> = [];
  const unsub = store.subscribe((binding) => {
    delivered.push(binding);
    opens.push(binding.state.open() as boolean | undefined);
  });
  deepStrictEqual(opens, [undefined]);
  const { destroy } = store.action(root);
  deepStrictEqual(opens, [undefined, false]);
  delivered.at(-1)?.commands.setOpen(true);
  await Promise.resolve();
  deepStrictEqual(opens, [undefined, false, true]);
  destroy();
  deepStrictEqual(opens, [undefined, false, true, undefined]);
  unsub();
  root.remove();
  dispose();
});

test("spinController accepts a platform controller definition", () => {
  const el = element();
  const binding = spinController(popover);
  let open = false;
  provideController(
    el,
    () => ({
      commands: {
        show: () => {
          open = true;
        },
      },
      state: { open: () => open },
    }),
    popover,
  );
  binding.ref(el);
  binding.commands.show();
  deepStrictEqual(open, true);
  deepStrictEqual(binding.state.open(), true);
});

test("spinController subscribe re-runs on state moves and stops after dispose", async () => {
  const el = element();
  const open = signal(false);
  provideController(el, () => ({
    commands: {},
    state: { open: () => open() },
  }));
  const binding = spinController(el);
  let runs = 0;
  const stop = binding.subscribe(() => runs++);
  deepStrictEqual(runs, 0);
  open(true);
  await Promise.resolve();
  deepStrictEqual(runs, 1);
  stop();
  open(false);
  await Promise.resolve();
  deepStrictEqual(runs, 1);
});

test("svelte spinController store re-delivers select moves after mount and holds after unsubscribe", async () => {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const { api, dispose } = select.createBridge(
    () => ({
      items: [
        { value: "bun", label: "bun" },
        { value: "npm", label: "npm" },
      ],
    }),
    () => root,
    "svelte-moves",
  );
  provideController(root, () => controllerView(api, ["setOpen"]));
  const store = createSvelteSpinController<
    { setOpen(open: boolean): void },
    { open: () => boolean }
  >();
  type Selection = SpinControllerHandle<{ setOpen(open: boolean): void }, { open: () => boolean }>;
  const seen: Selection[] = [];
  const delivered: Array<boolean | undefined> = [];
  const unsub = store.subscribe((binding) => {
    seen.push(binding);
    delivered.push(binding.state.open() as boolean | undefined);
  });
  const { destroy } = store.action(root);
  seen.at(-1)?.commands.setOpen(true);
  await Promise.resolve();
  seen.at(-1)?.commands.setOpen(false);
  await Promise.resolve();
  unsub();
  seen.at(-1)?.commands.setOpen(true);
  await Promise.resolve();
  destroy();
  root.remove();
  dispose();
  deepStrictEqual(delivered, [undefined, false, true, false]);
});

test("a compiled select observes HTML attributes and dispatches CustomEvents with no handle", () => {
  const RUNTIME = {
    ACTIONS,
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
const binding = select({ items: [{ value: "bun", label: "bun" }, { value: "npm", label: "npm" }] });
</script>
<div {...binding.Root()}>
  <button {...binding.Trigger()}>{binding.valueAsString}</button>
  <template for={binding.getRows()} as={row}>
    <div {...binding.Item(row)}>{row.label}</div>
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
