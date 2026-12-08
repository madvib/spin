import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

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

test("an unnamed framework set falls back to React and Solid", () => {
  const dts = renderComponentsDts(["studio-a"]);
  deepStrictEqual(declaredModules(dts), ["react", "solid-js"]);
});

test("Solid 2 reads the tags through its web JSX runtime", async () => {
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
  const root = await mkdtemp(join(tmpdir(), "spin-dts-"));
  try {
    await writeFile(join(root, "components.d.ts"), typed);
    await writeFile(
      join(root, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noCheck: true, target: "esnext", module: "esnext" },
        files: ["components.d.ts"],
      }),
    );
    const child = Bun.spawn(
      [join(import.meta.dir, "../../../../node_modules/.bin/tsc"), "-p", root],
      { stdout: "pipe", stderr: "pipe" },
    );
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    deepStrictEqual(code, 0, stdout + stderr);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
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
    `<button class="button-primary" aria-current="true">1</button>`,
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

test("template-used imports are wired into values", () => {
  const code = transformMarkup(
    [
      `<script lang="ts">`,
      `import { ui } from "@spinjs/spinnaret/runtime";`,
      `import type { X } from "./x.ts";`,
      `</script>`,
      `<div class={ui({ display: "flex" })}>x</div>`,
      ``,
    ].join("\n"),
    { id: "/virtual/wired.spin?spin-component", tag: "spin-wired", actions: EMPTY_ACTIONS },
  );
  deepStrictEqual(code.includes(`values["ui"] = ui;`), true);
  deepStrictEqual(code.includes(`values["X"]`), false);
});

test("a wired import renders through the template", async () => {
  const tag = "spin-wired-render";
  const code = transformMarkup(
    [
      `<script lang="ts">`,
      `import { ui } from "@spinjs/spinnaret/runtime";`,
      `</script>`,
      `<div class={ui({ display: "flex" })}>x</div>`,
      ``,
    ].join("\n"),
    { id: `/virtual/${tag}.spin?spin-component`, tag, actions: EMPTY_ACTIONS },
  );
  const generated = code
    .replace(/^import .*$/gm, "")
    .replace(/^export default .*$/m, "")
    .replace("export function create", "function create");
  const names = [...Object.keys(RUNTIME), "ui"];
  const args: unknown[] = [...Object.values(RUNTIME), () => "u-wired"];
  new Function(...names, generated)(...args);
  const el = document.createElement(tag);
  document.body.appendChild(el);
  deepStrictEqual(el.querySelector("div")?.className, "u-wired");
});

test("an include hoists the included script's imports", async () => {
  const resolved = await resolveIncludes(
    [
      `<script lang="ts">`,
      `import { slider } from "../slider.presentation.ts";`,
      ``,
      `const s = slider({ value: [7.5] });`,
      `</script>`,
      ``,
      `<include file="./basic.spin" />`,
      ``,
    ].join("\n"),
    "/virtual/slider/fractional.spin?spin-component",
    async () =>
      [
        `<script lang="ts">`,
        `import { ui } from "@spinjs/spinnaret/runtime";`,
        `import { tokens } from "@spinjs/theme/tokens";`,
        `import { slider } from "../slider.presentation.ts";`,
        ``,
        `const s = slider({ value: [50] });`,
        `</script>`,
        ``,
        `<div class={ui({ maxWidth: tokens.breakpoint.md })}>x</div>`,
        ``,
      ].join("\n"),
  );
  // The inlined markup names both helpers, so both imports travel; the
  // presentation import is already there, so it is not duplicated, and the
  // including file's own narrower declaration stands.
  deepStrictEqual(resolved.includes(`import { ui } from "@spinjs/spinnaret/runtime";`), true);
  deepStrictEqual(resolved.includes(`import { tokens } from "@spinjs/theme/tokens";`), true);
  deepStrictEqual(
    resolved.includes(`<div class={ui({ maxWidth: tokens.breakpoint.md })}>x</div>`),
    true,
  );
  deepStrictEqual(resolved.includes(`slider({ value: [7.5] })`), true);
  deepStrictEqual(resolved.includes(`slider({ value: [50] })`), false);
});
