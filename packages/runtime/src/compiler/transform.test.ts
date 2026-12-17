import { test } from "bun:test";
import assert, { deepStrictEqual, match } from "node:assert/strict";
import { parseHTML } from "@spinjs/spin/testing";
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
  define,
  effect,
  on,
  own,
  projectSlots,
  runAction,
  signal,
  text,
  uniqueId,
} from "@spinjs/spin";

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
  uniqueId,
};

const SOURCE = `<script lang="ts">
import { list } from "./list.machine.ts";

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
  // The script names a `./list.machine.ts` module: stand in a stub
  // component with the same surface (fields, createBridge, commands,
  // events), so the generated build wires a live bridge.
  const names = [...Object.keys(RUNTIME), "list"];
  const args: unknown[] = Object.values(RUNTIME);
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
        controller: { state: {}, commands: {} },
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
        bindings: [{ importSource: "@spinjs/spin/select", importedName: "select" }],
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
      "/repo/packages/runtime/src/carousel/examples/basic.spin",
      "spin/components",
      "app",
    ),
    "carousel-basic",
  );
  deepStrictEqual(
    tagForComponentSource(
      "/repo/packages/runtime/src/spin-tree-view/examples/async.spin",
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
      "/repo/packages/runtime/src/color-picker/color-picker.spin",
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

test("style-factory script consts wire as values, never as controller bridges", () => {
  const code = transformMarkup(
    [
      `<script lang="ts">`,
      `import { accordion } from "../accordion.machine.ts";`,
      `import { ui } from "@spinjs/spin";`,
      `const ctl = accordion();`,
      `const item = ui({ display: "flex" });`,
      `</script>`,
      `<div {...ctl.Root({ base: item })}>x</div>`,
      ``,
    ].join("\n"),
    { id: "/virtual/styled.spin?spin-component", tag: "spin-styled", actions: EMPTY_ACTIONS },
  );
  deepStrictEqual(code.includes(`const item = ui({ display: "flex" });`), true);
  deepStrictEqual(code.includes(`values["item"] = item;`), true);
  deepStrictEqual(code.includes(`itemBridge`), false);
  deepStrictEqual(code.includes(`ui.attach`), false);
});

test("a props declaration registers declared fields and wires values", () => {
  const code = transformMarkup(
    [
      `<script lang="ts">`,
      `import { props } from "@spinjs/spin";`,
      `import { combobox } from "@spinjs/spin/combobox";`,
      `interface Props { items: Item[]; loading: boolean }`,
      `const props = props<Props>({ items: [], loading: false });`,
      `const s = combobox({ items: props.items });`,
      `</script>`,
      `<div {...s.Root()}>{props.loading ? "Loading" : "Ready"}</div>`,
      ``,
    ].join("\n"),
    { id: "/virtual/props.spin?spin-component", tag: "spin-props", actions: EMPTY_ACTIONS },
  );
  deepStrictEqual(code.includes(`resolveSfcProps([{"name":"items","type":"Item[]"},{"name":"loading","type":"boolean"}], { items: [], loading: false }, () => hostProps)`), true);
  deepStrictEqual(code.includes(`values["props"] = props$resolved;`), true);
  deepStrictEqual(code.includes(`"items"`), true);
  deepStrictEqual(code.includes(`attrParsers["object[]"]`), true);
  deepStrictEqual(code.includes(`attrParsers["bool"]`), true);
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

test("an action callback can interpolate its own parameter", () => {
  const tag = "spin-report-action";
  const code = transformMarkup(
    '<p use:report={{ label: (count) => `Processed ${count} rows` }}></p>',
    { id: `/virtual/${tag}.spin?spin-component`, tag, actions: { imports: "", entries: ["report"] } },
  );
  const generated = code
    .replace(/^import .*$/gm, "")
    .replace(/^export default .*$/m, "")
    .replace("export function create", "function create");
  const report = (node: HTMLElement, param: { label: (count: number) => string }): void => {
    node.textContent = param.label(12);
  };
  new Function(...Object.keys(RUNTIME), "report", generated)(...Object.values(RUNTIME), report);
  const el = document.createElement(tag);
  document.body.appendChild(el);
  try {
    deepStrictEqual(el.textContent, "Processed 12 rows");
  } finally {
    el.remove();
  }
});

test("a kept keyed row gives its action the replacement row value", () => {
  const tag = "spin-report-row";
  const code = transformMarkup(
    `<script lang="ts">
import { rows } from "./rows.ts";
</script>
<template for={rows()} as={row} key={row.id}><p use:report={row.label}></p></template>`,
    { id: `/virtual/${tag}.spin?spin-component`, tag, actions: { imports: "", entries: ["report"] } },
  );
  const generated = code
    .replace(/^import .*$/gm, "")
    .replace(/^export default .*$/m, "")
    .replace("export function create", "function create");
  const rows = signal([{ id: "upload", label: "Uploading" }]);
  const report = (node: HTMLElement, label: string) => {
    node.textContent = label;
    return { update: (next: string) => { node.textContent = next; } };
  };
  new Function(...Object.keys(RUNTIME), "rows", "report", generated)(...Object.values(RUNTIME), rows, report);
  const el = document.createElement(tag);
  document.body.appendChild(el);
  try {
    const notice = el.querySelector("p");
    deepStrictEqual(notice?.textContent, "Uploading");
    rows([{ id: "upload", label: "Uploaded" }]);
    deepStrictEqual(notice?.textContent, "Uploaded");
  } finally {
    el.remove();
  }
});

test("an include hoists the included script's imports", async () => {
  const resolved = await resolveIncludes(
    [
      `<script lang="ts">`,
      `import { slider } from "../slider.machine.ts";`,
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
        `import { slider } from "../slider.machine.ts";`,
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

test("includes rewrite relative imports from nested directories", async () => {
  const files = new Map([
    [
      "/virtual/card/parts/row.spin",
      [
        `<script lang="ts">`,
        `import { rowHelper } from "./helper.ts";`,
        `import { shared } from "../shared.ts";`,
        `</script>`,
        `<include file="./deep/leaf.spin" />`,
      ].join("\n"),
    ],
    [
      "/virtual/card/parts/deep/leaf.spin",
      [
        `<script lang="ts">`,
        `import { leafHelper } from "./leaf-helper.ts";`,
        `</script>`,
        `<span>leaf</span>`,
      ].join("\n"),
    ],
  ]);
  const resolved = await resolveIncludes(
    [
      `<script lang="ts">`,
      `import { slider } from "./slider.machine.ts";`,
      `</script>`,
      `<include file="./parts/row.spin" />`,
    ].join("\n"),
    "/virtual/card/card.spin?spin-component",
    async (path) => files.get(path) ?? "",
  );
  match(resolved, /import \{ rowHelper \} from "\.\/parts\/helper\.ts";/);
  match(resolved, /import \{ shared \} from "\.\/shared\.ts";/);
  match(resolved, /import \{ leafHelper \} from "\.\/parts\/deep\/leaf-helper\.ts";/);
  const code = transformMarkup(resolved, {
    id: "/virtual/card/card.spin?spin-component",
    tag: "spin-card",
    actions: EMPTY_ACTIONS,
  });
  match(code, /import \{ rowHelper \} from "\.\/parts\/helper\.ts";/);
  match(code, /import \{ leafHelper \} from "\.\/parts\/deep\/leaf-helper\.ts";/);
});

test("same-directory includes keep relative import specifiers", async () => {
  const resolved = await resolveIncludes(
    [
      `<script lang="ts">`,
      `import { slider } from "./slider.machine.ts";`,
      `</script>`,
      `<include file="./row.spin" />`,
    ].join("\n"),
    "/virtual/card/card.spin?spin-component",
    async () =>
      [
        `<script lang="ts">`,
        `import { rowHelper } from "./helper.ts";`,
        `</script>`,
        `<span>row</span>`,
      ].join("\n"),
  );
  match(resolved, /import \{ rowHelper \} from "\.\/helper\.ts";/);
});

test("a dropped script statement fails with file, line, and allowed forms", () => {
  const source = [
    `<script lang="ts">`,
    `const items = [1, 2];`,
    `</script>`,
    `<p>{items.length}</p>`,
  ].join("\n");
  let message = "";
  try {
    transformMarkup(source, {
      id: "/virtual/dropped.spin?spin-component",
      tag: "spin-dropped",
      actions: EMPTY_ACTIONS,
    });
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  match(message, /\/virtual\/dropped\.spin\?spin-component:2:/);
  match(message, /const items = \[1, 2\];/);
  match(message, /imports/);
  match(message, /type/);
  match(message, /const name = factory/);
});

test("template expressions diagnose unknown names with scope guidance", () => {
  for (const [expression, name] of [
    [`{docment.title}`, `docment`],
    [`{document.title}`, `document`],
    [`{globalThis.document.title}`, `globalThis`],
  ] as const) {
    let message = "";
    try {
      transformMarkup(`<p>${expression}</p>`, {
        id: "/virtual/scope.spin?spin-component",
        tag: "spin-scope",
        actions: EMPTY_ACTIONS,
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    match(message, new RegExp(name));
    match(message, /script bindings/);
    match(message, /imports/);
    match(message, /parameters/);
    match(message, /globals/);
  }
});

test("an imported helper and arrow parameter render from a template expression", async () => {
  const tag = "spin-helper-render";
  const code = transformMarkup(
    [
      `<script lang="ts">`,
      `import { formatDates } from "./format.ts";`,
      `</script>`,
      `<p>{formatDates("2024").map((value) => value.slice(-2)).join("/")}</p>`,
      ``,
    ].join("\n"),
    { id: `/virtual/${tag}.spin?spin-component`, tag, actions: EMPTY_ACTIONS },
  );
  const generated = code
    .replace(/^import .*$/gm, "")
    .replace(/^export default .*$/m, "")
    .replace("export function create", "function create");
  const names = [...Object.keys(RUNTIME), "formatDates"];
  const formatDates = (year: string) => [`${year}-01`, `${year}-02`];
  new Function(...names, generated)(...Object.values(RUNTIME), formatDates);
  const el = document.createElement(tag);
  document.body.appendChild(el);
  try {
    deepStrictEqual(el.querySelector("p")?.textContent, "01/02");
  } finally {
    el.remove();
  }
});

test("a local helper call in a script binding fails with a template-expression hint", () => {
  const source = [
    `<script lang="ts">`,
    `import { formatDate } from "./format.ts";`,
    `const label = formatDate("2024-01-15");`,
    `</script>`,
    `<p>{label}</p>`,
  ].join("\n");
  let message = "";
  try {
    transformMarkup(source, {
      id: "/virtual/helper.spin?spin-component",
      tag: "spin-helper",
      actions: EMPTY_ACTIONS,
    });
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  match(message, /\/virtual\/helper\.spin\?spin-component:3:/);
  match(message, /formatDate/);
  match(message, /template expression/);
});

test("a compiled select observes HTML attributes and dispatches CustomEvents with no handle", async () => {
  const { select } = await import("../select/select.machine.ts");
  const win = window as unknown as { Event: typeof Event; CustomEvent: typeof CustomEvent };
  const prevEvent = globalThis.Event;
  const prevCustomEvent = globalThis.CustomEvent;
  globalThis.Event = win.Event;
  globalThis.CustomEvent = win.CustomEvent;
  const SOURCE = `<script lang="ts">
import { select } from "@spinjs/spin/select";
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
  globalThis.Event = prevEvent;
  globalThis.CustomEvent = prevCustomEvent;
});

test("template scope accepts as-expressions, typed/destructured arrow params, and regex literals", () => {
  const source = [
    `<p>{("x" as string)} {["a", "b"].map((item: Row) => item.label).join(",")} {[{ label: "a" }].map(({ label }: Row) => label).join(",")} {["a", "b"].filter((item) => /a(b|c)/.test(item)).length}</p>`,
  ].join("\n");
  const code = transformMarkup(source, {
    id: "/virtual/typed-scope.spin?spin-component",
    tag: "spin-typed-scope",
    actions: EMPTY_ACTIONS,
  });
  assert(code.includes('("x" as string)'), code);
  assert(code.includes("(item: Row) => item.label"), code);
  assert(code.includes("({ label }: Row) => label"), code);
  assert(code.includes("/a(b|c)/.test(item)"), code);
});

test("inspection injects the host binding and traces each bridge", () => {
  const source = [
    `<script lang="ts">`,
    `import { slider } from "./slider.machine.ts";`,
    `const s = slider({ value: [50] });`,
    `</script>`,
    `<p>hello</p>`,
  ].join("\n");
  const input = {
    id: "/virtual/inspected.spin?spin-component",
    tag: "spin-inspected",
    actions: EMPTY_ACTIONS,
  };
  const plain = transformMarkup(source, input);
  deepStrictEqual(plain.includes("__spinInspect"), false);
  const code = transformMarkup(source, {
    ...input,
    inspection: { module: "@spinjs/studio/probe", source: "src/Inspected.spin" },
  });
  match(code, /import \{ inspectHost as __spinInspect \} from "@spinjs\/studio\/probe";/);
  match(code, /const __spinBinding = __spinInspect\(el, scope, "src\/Inspected\.spin"\);/);
  match(code, /__spinBinding\("s"\)/);
});
