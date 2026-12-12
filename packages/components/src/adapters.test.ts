import { test } from "bun:test";
import assert from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { transformMarkup } from "./compiler/transform.ts";
import { select } from "./select/select.presentation.ts";
import * as runtime from "./runtime/index.ts";
import { spinController as createSvelteController } from "./svelte/svelte.ts";

const { window } = parseHTML("<!doctype html><html><body></body></html>");
Object.assign(globalThis, {
  window,
  document: window.document,
  customElements: window.customElements,
  HTMLElement: window.HTMLElement,
  SVGElement: window.SVGElement,
  Element: window.Element,
  Node: window.Node,
  Event: window.Event,
  CustomEvent: window.CustomEvent,
});

const SOURCE = `<script lang="ts">
import { select } from "@spinjs/components/select";
export const s = select({ items: [{ value: "bun", label: "bun" }, { value: "npm", label: "npm" }] });
</script>
<div {...s.Root()}>
  <button {...s.Trigger()}>{s.valueAsString}</button>
  <template for={s.getRows()} as={row}>
    <div {...s.Item(row)}>{row.label}</div>
  </template>
</div>`;

const code = transformMarkup(SOURCE, {
  id: "/virtual/app-select.spin?spin-component",
  tag: "app-select",
  actions: { imports: "", entries: [] },
});
const generated = code
  .replace(/^import .*$/gm, "")
  .replace(/^export default .*$/m, "")
  .replace("export function create", "function create");
const names = [...Object.keys(runtime), "select", "__spinEffect", "__spinUntrack"];
const args: unknown[] = [...Object.values(runtime), select, runtime.effect, runtime.untrack];
new Function(...names, generated)(...args);

const tick = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await Promise.resolve();
};

function mountSelect(): HTMLElement {
  const el = window.document.createElement("app-select") as HTMLElement;
  window.document.body.appendChild(el);
  return el;
}

test("svelte consumer publishes snapshots and throws after destroy", async () => {
  const el = mountSelect();
  const controller = createSvelteController(select);
  const seen: Array<boolean | undefined> = [];
  const unsub = controller.subscribe((snapshot) => {
    seen.push(snapshot?.open);
  });
  const action = controller.action(el);
  await tick();
  assert.deepEqual(seen, [undefined, false]);
  controller.commands.setOpen(true);
  await tick();
  assert.deepEqual(seen, [undefined, false, true]);
  action.destroy();
  assert.deepEqual(seen.at(-1), undefined);
  assert.throws(() => controller.commands.setOpen(false), /disposed/);
  unsub();
  el.remove();
});

test("react consumer republishes snapshots and throws after unmount", async () => {
  const { createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { useSpinController } = await import("./react/react.ts");
  const container = window.document.createElement("div");
  window.document.body.appendChild(container);
  type Handle = ReturnType<typeof useSpinController<typeof select>>;
  let captured: Handle | undefined;
  function App() {
    const selection = useSpinController(select);
    captured = selection;
    return createElement("app-select", { ref: selection.ref });
  }
  const root = createRoot(container as unknown as Element);
  root.render(createElement(App));
  await tick();
  await tick();
  assert.equal(captured!.state?.open, false);
  captured!.commands.setOpen(true);
  await tick();
  assert.equal(captured!.state?.open, true);
  root.unmount();
  await tick();
  assert.throws(() => captured!.commands.setOpen(false), /disposed/);
});

test("vue consumer republishes snapshots through a computed", async () => {
  const { createApp, h, nextTick } = await import("vue");
  const { useSpinController } = await import("./vue/vue.ts");
  const container = window.document.createElement("div");
  window.document.body.appendChild(container);
  type Handle = ReturnType<typeof useSpinController<typeof select>>;
  let captured: Handle | undefined;
  const app = createApp({
    setup() {
      const selection = useSpinController(select);
      captured = selection;
      return () => h("app-select", { ref: selection.ref as never });
    },
  });
  app.mount(container as unknown as Element);
  await nextTick();
  assert.equal(captured!.state.value?.open, false);
  captured!.commands.setOpen(true);
  await nextTick();
  assert.equal(captured!.state.value?.open, true);
  app.unmount();
});
