import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { build } from "vite";
import { initProject } from "@spinjs/server/project";
import { spin } from "@spinjs/dev/plugin";

const repo = resolve(import.meta.dir, "../../../..");

test("the handed-off controller drives only its instance; disposal revokes it", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-value-controller-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "value-controller", type: "module" }),
    );
    await mkdir(join(root, "src"));
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const initialized = await initProject({
      root,
      name: "brand",
      language: "editorial",
      bundler: "vite",
      prefix: "value-controller",
    });
    assert.equal(initialized.error, null, initialized.error ?? "");
    const source = await readFile(
      join(repo, "packages/runtime/src/select/examples/basic.spin"),
      "utf8",
    );
    await mkdir(join(root, "spin/components/select"), { recursive: true });
    await writeFile(
      join(root, "spin/components/select/basic.spin"),
      source
        .replace('from "../select.machine.ts"', 'from "@spinjs/runtime"')
        .replace("const s = select(", "export const s = select("),
    );
    await writeFile(
      join(root, "spin/components/rows-select.spin"),
      `<script lang="ts">
import { select } from "@spinjs/runtime";
interface Row { value: string; label: string }
interface Props { rows: Row[] }
const props = props<Props>({ rows: [{ value: "apple", label: "Apple" }] });
const s = select({ get items() { return props.rows; } });
</script>
<div {...s.Root()}>
  <button {...s.Trigger()}>{s.valueAsString}</button>
  <template for={s.getRows()} as={row}>
    <div {...s.Item(row)}>{row.label}</div>
  </template>
</div>
`,
    );
    await writeFile(
      join(root, "src/main.ts"),
      `import "spin/styles.css";
import "spin/components";
import type { ControllerFor, SpinElementProps } from "@spinjs/runtime/runtime";
import { select } from "@spinjs/runtime";

const good: SpinElementProps<typeof select> = { items: [], disabled: false };
void good;
// @ts-expect-error "order" is machine context, not a declared element input
const bad: SpinElementProps<typeof select> = { order: [] };
void bad;

type SelectController = ControllerFor<typeof select>;
type BasicEl = HTMLElementTagNameMap["value-controller-select-basic"];

const details: string[] = [];
const releases: string[] = [];
const handles = new Map<string, SelectController | undefined>();
let retainedSecond: SelectController | undefined;
const lastValues = new Map<string, readonly string[]>();
function wire(id: string): BasicEl {
  const el = document.getElementById(id) as unknown as BasicEl;
  el.addEventListener("value-change", (event) => {
    const value = (event as CustomEvent<{ value: readonly string[] }>).detail.value;
    lastValues.set(id, value);
    details.push(id + ":" + value.join(","));
  });
  el.receiveControllers = (value) => {
    handles.set(id, value?.s);
    if (id === "second" && value !== undefined) retainedSecond = value.s;
    releases.push(id + ":" + (value === undefined ? "released" : "live"));
  };
  return el;
}
const first = wire("first");
const second = wire("second");
const rowsEl = document.getElementById("rows")!;
const fruit = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
  { value: "date", label: "Date" },
];
function on(id: string, run: () => void): void {
  document.getElementById(id)!.addEventListener("click", run);
}
function show(id: string, text: string): void {
  document.getElementById(id)!.textContent = text;
}
on("set-second", () => handles.get("second")?.commands.setValue(["apple"]));
on("read-second", () => show("out-second", handles.get("second")?.state.value().join(",") ?? "none"));
on("mutate-row", () => {
  let outcome = "no-throw";
  try {
    const rows = handles.get("second")!.state.selectedItems();
    (rows[0] as { label: string }).label = "Hacked";
  } catch {
    outcome = "threw";
  }
  show("out-mutate", outcome + ":" + (handles.get("second")?.state.selectedItems()[0]?.label ?? "none"));
});
on("remove-second", () => {
  document.getElementById("second")!.remove();
});
on("probe-disposed", () => {
  let outcome = "no-throw";
  try {
    retainedSecond!.commands.setValue(["date"]);
  } catch (error) {
    outcome = error instanceof Error ? error.message : "threw";
  }
  show("out-disposed", outcome);
});
on("add-cantaloupe", () => {
  (first as unknown as { items: typeof fruit }).items = [...fruit, { value: "cantaloupe", label: "Cantaloupe" }];
});
on("move-first", () => {
  document.getElementById("dock")!.appendChild(first);
  handles.get("first")?.commands.setValue(["date"]);
});
on("add-row", () => {
  (rowsEl as unknown as { rows: { value: string; label: string }[] }).rows = [
    { value: "pear", label: "Pear" },
  ];
});
const registry = window as unknown as {
  __state: { details(): string[]; releases(): string[] };
};
registry.__state = {
  details: () => [...details],
  releases: () => [...releases],
};
`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>
<html lang="en" data-theme="brand" data-mode="light"><body>
<value-controller-select-basic id="first" value="banana"></value-controller-select-basic>
<value-controller-select-basic id="second" value="cherry"></value-controller-select-basic>
<value-controller-rows-select id="rows"></value-controller-rows-select>
<div id="dock"></div>
<button id="set-second">Select apple on second</button>
<button id="read-second">Read second</button><output id="out-second"></output>
<button id="mutate-row">Mutate second row</button><output id="out-mutate"></output>
<button id="remove-second">Remove second</button>
<button id="probe-disposed">Probe disposed</button><output id="out-disposed"></output>
<button id="add-cantaloupe">Add cantaloupe</button>
<button id="move-first">Move first</button>
<button id="add-row">Add pear row</button>
<script type="module" src="/src/main.ts"></script></body></html>`,
    );
    await build({ root, configFile: false, logLevel: "silent", plugins: [spin.vite()] });

    const tscArgs = [
      "--noEmit",
      "--strict",
      "--target",
      "es2022",
      "--module",
      "esnext",
      "--moduleResolution",
      "bundler",
      "--allowImportingTsExtensions",
      "--lib",
      "es2022,dom",
      "--skipLibCheck",
      "src/main.ts",
    ];
    for (const extra of ["src/spin-components.d.ts", "src/spin-virtual-modules.d.ts"]) {
      if (existsSync(join(root, extra))) tscArgs.push(extra);
    }
    const tsc = spawnSync(join(root, "node_modules/typescript/bin/tsc"), tscArgs, {
      cwd: root,
      encoding: "utf8",
      timeout: 120_000,
    });
    assert.equal(tsc.status, 0, `${tsc.stdout ?? ""}${tsc.stderr ?? ""}`);

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(request) {
        const pathname = new URL(request.url).pathname;
        const file = Bun.file(join(root, "dist", pathname === "/" ? "index.html" : pathname));
        const contentType = pathname.endsWith(".js")
          ? "text/javascript"
          : pathname.endsWith(".css")
            ? "text/css"
            : "text/html";
        return new Response(file, { headers: { "content-type": contentType } });
      },
    });
    browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`http://127.0.0.1:${server.port}/`);
    const firstEl = page.locator("#first");
    const secondEl = page.locator("#second");
    const firstTrigger = firstEl.getByRole("combobox");
    const secondTrigger = secondEl.getByRole("combobox");
    assert.match(await firstTrigger.innerText(), /Banana/);
    assert.match(await secondTrigger.innerText(), /Cherry/);

    await page.getByRole("button", { name: "Select apple on second" }).click();
    assert.match(await secondTrigger.innerText(), /Apple/);
    assert.match(await firstTrigger.innerText(), /Banana/);
    await page.getByRole("button", { name: "Read second" }).click();
    assert.equal(await page.locator("#out-second").textContent(), "apple");

    await page.getByRole("button", { name: "Mutate second row" }).click();
    assert.equal(await page.locator("#out-mutate").textContent(), "threw:Apple");

    await page.getByRole("button", { name: "Remove second" }).click();
    await page.waitForFunction(() =>
      (window as unknown as { __state: { releases(): string[] } }).__state
        .releases()
        .includes("second:released"),
    );
    await page.getByRole("button", { name: "Probe disposed" }).click();
    assert.match((await page.locator("#out-disposed").textContent()) ?? "", /disposed/);

    await page.getByRole("button", { name: "Add cantaloupe" }).click();
    await firstTrigger.click();
    await firstEl.getByRole("option", { name: "Cantaloupe" }).click();
    assert.match(await firstTrigger.innerText(), /Cantaloupe/);
    const detailsNow = await page.evaluate(() =>
      (window as unknown as { __state: { details(): string[] } }).__state.details(),
    );
    assert.ok(detailsNow.includes("first:cantaloupe"), JSON.stringify(detailsNow));

    await firstEl.evaluate((el) => el.setAttribute("disabled", "false"));
    await firstTrigger.click();
    await firstEl.getByRole("option", { name: "Apple" }).waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await firstEl.evaluate((el) => {
      (el as unknown as { disabled: boolean }).disabled = true;
    });
    await page.waitForFunction(
      () => document.querySelector("#first [role='combobox']")?.hasAttribute("disabled") === true,
    );
    await firstEl.evaluate((el) => {
      (el as unknown as { disabled: boolean }).disabled = false;
    });

    await page.getByRole("button", { name: "Move first" }).click();
    assert.match(await firstTrigger.innerText(), /Date/);

    await page.getByRole("button", { name: "Add pear row" }).click();
    const rowsTrigger = page.locator("#rows").getByRole("combobox");
    await rowsTrigger.click();
    await page.locator("#rows").getByRole("option", { name: "Pear" }).waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 240_000);
