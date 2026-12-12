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

test("an exported SFC binding hands its machine controller to the host property", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-machine-controller-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "machine-controller-check", type: "module" }),
    );
    await mkdir(join(root, "src"));
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const made = await initProject({ root, name: "brand", language: "editorial", bundler: "vite" });
    assert.equal(made.error, null, made.error ?? "");
    const source = await readFile(
      join(repo, "packages/components/src/select/examples/basic.spin"),
      "utf8",
    );
    await mkdir(join(root, "spin/components/select"), { recursive: true });
    await writeFile(
      join(root, "spin/components/select/basic.spin"),
      source
        .replace('from "../select.presentation.ts"', 'from "@spinjs/components"')
        .replace("const s = select({", "export const s = select({"),
    );
    await writeFile(
      join(root, "src/main.ts"),
      `import "spin/styles.css";
import "spin/components";
const el = document.querySelector("machine-controller-check-select-basic");
const calls1: string[] = [];
const calls2: string[] = [];
let selection;
el.receiveControllers = (value) => {
  calls1.push(value === undefined ? "released" : "live");
  selection = value?.s;
};
const registry = window;
registry.__controllerState = {
  calls1,
  calls2,
  open: () => selection?.state.open(),
  setOpen: (open) => { selection?.commands.setOpen(open); },
  replace: () => {
    el.receiveControllers = (value) => {
      calls2.push(value === undefined ? "released" : "live");
      selection = value?.s;
    };
  },
};
`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>
<html lang="en" data-theme="brand" data-mode="light"><body>
<machine-controller-check-select-basic></machine-controller-check-select-basic>
<script type="module" src="/src/main.ts"></script></body></html>`,
    );
    await build({ root, configFile: false, logLevel: "silent", plugins: [spin.vite()] });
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
    const host = page.locator("machine-controller-check-select-basic");
    await host.waitFor({ state: "attached" });
    type State = {
      calls1: string[];
      calls2: string[];
      open(): boolean | undefined;
      setOpen(open: boolean): void;
      replace(): void;
    };
    const calls = (): Promise<{ calls1: string[]; calls2: string[] }> =>
      page.evaluate(() => {
        const current = (window as unknown as { __controllerState: State }).__controllerState;
        return { calls1: [...current.calls1], calls2: [...current.calls2] };
      });

    await page.waitForFunction(() => {
      const current = (window as unknown as { __controllerState: State }).__controllerState;
      return current.calls1.length === 1 && current.open() === false;
    });
    assert.deepEqual((await calls()).calls1, ["live"]);

    await page.evaluate(() => {
      (window as unknown as { __controllerState: State }).__controllerState.setOpen(true);
    });
    await host.getByRole("option", { name: "Apple" }).waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const current = (window as unknown as { __controllerState: State }).__controllerState;
      return current.open() === true;
    });

    await page.evaluate(() => {
      (window as unknown as { __controllerState: State }).__controllerState.replace();
    });
    await page.waitForFunction(() => {
      const current = (window as unknown as { __controllerState: State }).__controllerState;
      return current.calls1.length === 2 && current.calls2.length === 1 && current.open() === true;
    });
    const afterReplace = await calls();
    assert.deepEqual(afterReplace.calls1, ["live", "released"]);
    assert.deepEqual(afterReplace.calls2, ["live"]);

    await page.evaluate(() => {
      (window as unknown as { __controllerState: State }).__controllerState.setOpen(false);
    });
    await page.waitForFunction(() => {
      const current = (window as unknown as { __controllerState: State }).__controllerState;
      return current.open() === false;
    });
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);
