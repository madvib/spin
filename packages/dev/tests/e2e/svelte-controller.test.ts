import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { build } from "vite";
import { initProject } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");

test("svelte spinController store delivers a compiled select's open moves in a real browser", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-svelte-controller-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "svelte-check", type: "module" }));
    await mkdir(join(root, "src"), { recursive: true });
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const made = await initProject({ root, name: "brand", language: "editorial", bundler: "vite" });
    assert.equal(made.error, null, made.error ?? "");
    const source = await readFile(join(repo, "packages/components/src/select/examples/basic.spin"), "utf8");
    await mkdir(join(root, "spin/components/select"), { recursive: true });
    await writeFile(
      join(root, "spin/components/select/basic.spin"),
      source.replace('from "../select.presentation.ts"', 'from "@spinjs/components"'),
    );
    await writeFile(join(root, "src/main.ts"), `import "spin/styles.css";
import "spin/components";
import { spinController } from "@spinjs/components/svelte";

const el = document.querySelector("svelte-check-select-basic") as Element;
const store = spinController<{ setOpen(open: boolean): void }, { open: () => boolean | undefined }>();
const delivered: Array<boolean | undefined> = [];
let latest: { commands: { setOpen(open: boolean): void }; state: { open(): boolean | undefined } } | undefined;
const unsub = store.subscribe((binding) => {
  latest = binding;
  const open = binding.state.open();
  if (delivered.length === 0 || delivered.at(-1) !== open) delivered.push(open);
});
let handle = store.action(el);

const registry = window as unknown as { __selection: unknown };
registry.__selection = {
  opens: (): Array<boolean | undefined> => [...delivered],
  setOpen: (open: boolean): void => {
    latest?.commands.setOpen(open);
  },
  destroy: (): void => {
    handle.destroy();
  },
  remount: (): void => {
    handle = store.action(el);
  },
  unsub: (): void => {
    unsub();
  },
};
`);
    await writeFile(join(root, "index.html"), `<!doctype html>
<html lang="en" data-theme="brand" data-mode="light"><body>
<svelte-check-select-basic></svelte-check-select-basic>
<script type="module" src="/src/main.ts"></script></body></html>`);
    await build({ root, configFile: false, logLevel: "silent", plugins: [spin.vite()] });
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(request) {
        const pathname = new URL(request.url).pathname;
        const file = Bun.file(join(root, "dist", pathname === "/" ? "index.html" : pathname));
        const contentType = pathname.endsWith(".js") ? "text/javascript" : pathname.endsWith(".css") ? "text/css" : "text/html";
        return new Response(file, { headers: { "content-type": contentType } });
      },
    });
    browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`http://127.0.0.1:${server.port}/`);
    await page.locator("svelte-check-select-basic").waitFor({ state: "attached" });
    const opens = (): Promise<Array<boolean | undefined>> =>
      page.evaluate((): Array<boolean | undefined> => {
        const registry: { __selection: { opens(): Array<boolean | undefined> } } =
          window as unknown as { __selection: { opens(): Array<boolean | undefined> } };
        return registry.__selection.opens();
      });
    const command = (name: "setOpen" | "destroy" | "remount" | "unsub", value?: boolean): Promise<void> =>
      page.evaluate((input: { name: string; value?: boolean }): void => {
        const registry: { __selection: Record<string, (value?: boolean) => void> } =
          window as unknown as { __selection: Record<string, (value?: boolean) => void> };
        registry.__selection[input.name](input.value);
      }, { name, value });
    const settled = async (count: number): Promise<void> => {
      await page.waitForFunction(
        (expected: number): boolean => {
          const registry: { __selection?: { opens(): unknown[] } } =
            window as unknown as { __selection?: { opens(): unknown[] } };
          return (registry.__selection?.opens().length ?? 0) >= expected;
        },
        count,
      );
    };
    await settled(2);
    assert.deepEqual(await opens(), [undefined, false]);
    await page.locator("svelte-check-select-basic [role=combobox]").click();
    await page.getByRole("option", { name: "Apple" }).waitFor({ state: "visible" });
    await settled(3);
    assert.deepEqual(await opens(), [undefined, false, true]);
    await command("setOpen", false);
    await settled(4);
    assert.deepEqual(await opens(), [undefined, false, true, false]);
    await command("destroy");
    await settled(5);
    assert.deepEqual(await opens(), [undefined, false, true, false, undefined]);
    await command("remount");
    await settled(6);
    assert.deepEqual(await opens(), [undefined, false, true, false, undefined, false]);
    await command("setOpen", true);
    await page.getByRole("option", { name: "Apple" }).waitFor({ state: "visible" });
    await settled(7);
    assert.deepEqual(await opens(), [undefined, false, true, false, undefined, false, true]);
    await command("unsub");
    await command("setOpen", false);
    await page.getByRole("option", { name: "Apple" }).waitFor({ state: "hidden" });
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    assert.deepEqual(await opens(), [undefined, false, true, false, undefined, false, true]);
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
