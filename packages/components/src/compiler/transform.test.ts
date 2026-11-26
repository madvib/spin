import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import ts from "typescript";

// The shim installs its own globals; declaring them here keeps linkedom's
// Window out of the shared program, exactly as element.test.ts does.
import {
  renderComponentsDts,
  renderComponentsModule,
  resolveIncludes,
  tagForComponentSource,
  tagForProjectFile,
  transformMarkup,
} from "./transform.ts";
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
  scope,
  signal,
  text,
  uniqueId,
} from "@spinjs/components/runtime";

const { window } = parseHTML("<!doctype html><html><body></body></html>");
const { document, customElements, HTMLElement, Element, Node } = window;
Object.assign(globalThis, {
  document,
  customElements,
  HTMLElement,
  Element,
  Node,
});

const EMPTY_ACTIONS = { imports: "", entries: [] as readonly string[] };

/** The runtime symbols the generated module imports. */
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
import { list } from "./list.presentation.ts";

const machine = list({ items: [{ label: "seed" }] });
</script>
<template for={machine.getItems()} as={row}><p>{row.label}</p></template>`;

/** Compiles `SOURCE` through the transform and registers it under `tag`. */
async function compile(tag: string): Promise<string> {
  const id = `/virtual/${tag}.spin?spin-component`;
  const code = transformMarkup(
    await resolveIncludes(SOURCE, id, async () => {
      throw new Error("no files in test");
    }),
    { id, tag, actions: EMPTY_ACTIONS },
  );
  const generated = code
    .replace(/^import .*$/gm, "")
    .replace(/^export default .*$/m, "")
    .replace("export function create", "function create");
  // The script names a `./list.presentation.ts` module: stand in a stub
  // component with the same surface (fields, createBridge, commands,
  // events), so the generated build wires a live bridge.
  const names = [...Object.keys(RUNTIME), "list"];
  const args: unknown[] = [...Object.values(RUNTIME)];
  const listStub = (seed: { items: { label: string }[] }) => seed;
  Object.assign(listStub, {
    fields: ["items"],
    commands: [],
    events: {},
    createBridge: (props: () => Record<string, unknown>, _root: () => Element, _id: string) => {
      const items = signal<readonly { label: string }[]>(
        (props()["items"] as { label: string }[]) ?? [],
      );
      return {
        api: {
          getItems: () => items(),
        },
        dispose: () => {},
      };
    },
  });
  args.push(listStub);
  new Function(...names, generated)(...args);
  return tag;
}

type Item = { label: string };
type ListElement = HTMLElement & { items?: Item[] };

const rows = (el: HTMLElement) => [...el.querySelectorAll("p")].map((p) => p.textContent);

test("a script-bound bridge renders its seed items", async () => {
  const tag = await compile("spin-script-seed");
  const el = document.createElement(tag) as ListElement;
  document.body.appendChild(el);
  deepStrictEqual(rows(el), ["seed"]);
});

test("project tags carry the prefix and the path under the components dir", () => {
  deepStrictEqual(
    tagForProjectFile("/root/spin/components/color-picker.spin", "spin/components", "studio"),
    "studio-color-picker",
  );
  deepStrictEqual(
    tagForProjectFile("/root/spin/components/forms/login.spin", "spin/components", "studio"),
    "studio-forms-login",
  );
  deepStrictEqual(
    tagForProjectFile("/root/spin/components/spin-modal.spin", "spin/components", "studio"),
    "spin-modal",
  );
});

test("the registration module imports every file from the project root", () => {
  deepStrictEqual(
    renderComponentsModule(["spin/components/a.spin", "spin/components/b.spin"]),
    'import "/spin/components/a.spin";\nimport "/spin/components/b.spin";\n',
  );
});

function declaredModules(dts: string): string[] {
  return [...dts.matchAll(/^declare module "([^"]+)" \{/gm)].map((m) => m[1]!);
}

test("the generated types name every tag in the DOM map and the named frameworks", () => {
  const dts = renderComponentsDts(["studio-b", "studio-a"], ["react", "vue"]);
  for (const tag of ["studio-a", "studio-b"]) {
    deepStrictEqual(dts.includes(`"${tag}": HTMLElement & SpinProjectComponentAttributes;`), true);
    deepStrictEqual(dts.includes(`"${tag}": SpinProjectComponentAttributes;`), true);
  }
  deepStrictEqual(declaredModules(dts), ["react", "vue"]);
  deepStrictEqual(dts.includes('declare module "spin/styles.css";'), true);
  deepStrictEqual(dts.includes('declare module "spin.css";'), true);
  deepStrictEqual(dts.includes('declare module "uno.css";'), true);
  deepStrictEqual(dts.includes('declare module "spin/components";'), true);
  deepStrictEqual(dts.includes('declare module "*.spin";'), true);
});

test("an unnamed framework set falls back to React and Solid", () => {
  const dts = renderComponentsDts(["studio-a"]);
  deepStrictEqual(declaredModules(dts), ["react", "solid-js"]);
});

test("Solid 2 reads the tags through its web JSX runtime", () => {
  const dts = renderComponentsDts(["studio-a"], ["solid2"]);
  deepStrictEqual(declaredModules(dts), ["@solidjs/web/jsx-runtime"]);
  deepStrictEqual(dts.includes('"studio-a": SpinProjectComponentAttributes;'), true);
  const typed = renderComponentsDts(
    [
      {
        tag: "ui-select",
        bindings: [{ importSource: "@spinjs/components/select", importedName: "select" }],
      },
    ],
    ["solid2"],
  );
  deepStrictEqual(typed.includes("on${Capitalize<keyof"), true);
  const diagnostics = ts.transpileModule(typed, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    reportDiagnostics: true,
  }).diagnostics ?? [];
  deepStrictEqual(
    diagnostics.map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")),
    [],
  );
});

test("svelte reads the tags through its elements module", () => {
  const dts = renderComponentsDts(["studio-a"], ["svelte"]);
  deepStrictEqual(declaredModules(dts), ["svelte/elements"]);
  deepStrictEqual(dts.includes("SvelteHTMLElements"), true);
});

test(".spin components reject <style> blocks", () => {
  const src = [
    `<style>`,
    `button[aria-current="true"] { @apply w-4; }`,
    `</style>`,
    `<button class="primary" aria-current="true">1</button>`,
  ].join("\n");
  let err = "";
  try {
    transformMarkup(src, {
      id: "/proj/spin/components/pager.spin?spin-component",
      tag: "app-pager",
      actions: EMPTY_ACTIONS,
    });
  } catch (e) {
    err = e instanceof Error ? e.message : String(e);
  }
  deepStrictEqual(err.includes("<style>"), true);
});

test("tagForComponentSource resolves example and project .spin paths uniformly", () => {
  deepStrictEqual(
    tagForComponentSource(
      "/repo/packages/components/src/carousel/examples/basic.spin",
      "spin/components",
      "app",
    ),
    "carousel-basic",
  );
  deepStrictEqual(
    tagForComponentSource(
      "/repo/packages/components/src/spin-tree-view/examples/async.spin",
      "spin/components",
      "app",
    ),
    "tree-view-async",
  );
  deepStrictEqual(
    tagForComponentSource(
      "/proj/spin/components/billing/color-picker.spin",
      "spin/components",
      "acme",
    ),
    "acme-billing-color-picker",
  );
  deepStrictEqual(
    tagForComponentSource(
      "/repo/packages/components/src/color-picker/color-picker.spin",
      "spin/components",
      "app",
    ),
    "spin-color-picker",
  );
});

test("built-in use: actions resolve from the registry in .spin markup", () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const addedRaf = typeof g["requestAnimationFrame"] !== "function";
  const addedCancel = typeof g["cancelAnimationFrame"] !== "function";
  if (addedRaf) {
    g["requestAnimationFrame"] = () => 0;
  }
  if (addedCancel) {
    g["cancelAnimationFrame"] = () => {};
  }
  const code = transformMarkup(`<div use:dismissable={{ armedByFrame: false, onEscape }}></div>`, {
    id: "/virtual/spin-action-builtin.spin?spin-component",
    tag: "spin-action-builtin",
    actions: EMPTY_ACTIONS,
  });
  const generated =
    code
      .replace(/^import .*$/gm, "")
      .replace(/^export default .*$/m, "")
      .replace("export function create", "function create") + "\nreturn { create, actions };";
  const names = [...Object.keys(RUNTIME)];
  const args: unknown[] = [...Object.values(RUNTIME)];
  const { create, actions } = new Function(...names, generated)(...args) as {
    create: (
      actions: Record<string, unknown>,
      values: Record<string, unknown>,
      host: unknown,
    ) => { nodes: Node[] };
    actions: Record<string, unknown>;
  };
  let escapes = 0;
  const onEscape = () => {
    escapes++;
  };
  const owner = scope();
  const { nodes } = owner.run(() => create(actions, { onEscape }, document.body));
  for (const node of nodes) document.body.appendChild(node);
  try {
    const WindowEvent = (window as unknown as { Event: typeof Event }).Event;
    const event = new WindowEvent("keydown", { bubbles: true }) as unknown as Record<
      string,
      unknown
    >;
    event["key"] = "Escape";
    document.dispatchEvent(event as unknown as Event);
    deepStrictEqual(escapes, 1);
  } finally {
    for (const node of nodes) node.parentNode?.removeChild(node);
    owner.dispose();
    if (addedRaf) delete g["requestAnimationFrame"];
    if (addedCancel) delete g["cancelAnimationFrame"];
  }
});
