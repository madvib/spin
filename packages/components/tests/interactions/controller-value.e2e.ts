import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { build } from "vite";
import { initProject } from "@spinjs/server/project";
import { spin } from "@spinjs/dev";

const repo = resolve(import.meta.dir, "../../../..");

test("a controller reads and changes a compiled select that exposes a value property", async () => {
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
      join(repo, "packages/components/src/select/examples/basic.spin"),
      "utf8",
    );
    await mkdir(join(root, "spin/components/select"), { recursive: true });
    await writeFile(
      join(root, "spin/components/select/basic.spin"),
      source.replace('from "../select.presentation.ts"', 'from "@spinjs/components"'),
    );
    await writeFile(
      join(root, "src/main.ts"),
      `import "spin/styles.css";
import "spin/components";
import { spinController } from "@spinjs/components/controller";
import { select } from "@spinjs/components";
const element = document.querySelector("value-controller-select-basic")!;
const controller = spinController(element, select);
const output = document.querySelector("output")!;
document.querySelector("#read")!.addEventListener("click", () => {
  output.textContent = controller.state.value()?.join(",") ?? "unavailable";
});
document.querySelector("#set")!.addEventListener("click", () => {
  controller.commands.setValue(["apple"]);
});`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>
<html lang="en" data-theme="brand" data-mode="light"><body>
<value-controller-select-basic></value-controller-select-basic>
<button id="read">Read selection</button><button id="set">Select apple</button><output></output>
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
    const selectElement = page.locator("value-controller-select-basic");
    const trigger = selectElement.getByRole("combobox");
    await trigger.click();
    await selectElement.getByRole("option", { name: "Banana" }).click();
    assert.match(await trigger.innerText(), /Banana/);
    await page.getByRole("button", { name: "Read selection" }).click();
    assert.equal(await page.locator("output").textContent(), "banana");
    await page.getByRole("button", { name: "Select apple" }).click();
    assert.match(await trigger.innerText(), /Apple/);
    await page.getByRole("button", { name: "Read selection" }).click();
    assert.equal(await page.locator("output").textContent(), "apple");
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
