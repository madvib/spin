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

test("Spin selection components preserve updated application data and submit with a native field", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-form-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "form-check", type: "module" }));
    await mkdir(join(root, "src"));
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const made = await initProject({ root, name: "brand", language: "editorial", bundler: "vite" });
    assert.equal(made.error, null, made.error ?? "");
    const source = await readFile(join(repo, "packages/components/src/select/examples/basic.spin"), "utf8");
    await mkdir(join(root, "spin/components/select"), { recursive: true });
    await writeFile(
      join(root, "spin/components/select/basic.spin"),
      source
        .replace('from "../select.presentation.ts"', 'from "@spinjs/components"')
        .replaceAll("{row.label}</span>", "{row.label} {row.note}</span>"),
    );
    const comboSource = await readFile(join(repo, "packages/components/src/combobox/examples/basic.spin"), "utf8");
    await mkdir(join(root, "spin/components/combobox"), { recursive: true });
    await writeFile(
      join(root, "spin/components/combobox/basic.spin"),
      comboSource
        .replace('from "../combobox.presentation.ts"', 'from "@spinjs/components"')
        .replaceAll("{row.label}</span>", "{row.label} {row.note}</span>"),
    );
    await writeFile(join(root, "src/main.ts"), `import "spin/styles.css";
import "spin/components";
const form = document.querySelector("form")!;
const result = document.querySelector("output")!;
const select = document.querySelector("form-check-select-basic") as HTMLElement & { items: unknown[] };
const combo = document.querySelector("form-check-combobox-basic") as HTMLElement & { items: unknown[] };
const items = (note: string) => [
  { value: "apple", label: "Apple", note: "red" },
  { value: "banana", label: "Banana", note },
];
select.items = items("ripe");
combo.items = items("ripe");
document.querySelector("#refresh")!.addEventListener("click", () => {
  select.items = items("golden");
  combo.items = items("golden");
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  result.textContent = String(data.get("fruit")) + " / " + String(data.get("note"));
});`);
    await writeFile(join(root, "index.html"), `<!doctype html>
<html lang="en" data-theme="brand" data-mode="light"><body>
<form><form-check-select-basic name="fruit"></form-check-select-basic><form-check-combobox-basic></form-check-combobox-basic>
<label>Note <input name="note"></label><button id="refresh" type="button">Refresh</button><button type="submit">Save</button></form>
<output></output><script type="module" src="/src/main.ts"></script></body></html>`);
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
    await page.getByLabel("Note").fill("Urgent");
    await page.locator("form-check-select-basic [role=combobox]").click();
    assert.equal(await page.getByRole("option", { name: "Banana ripe" }).textContent(), "Banana ripe");
    await page.keyboard.press("Escape");
    await page.locator("form-check-combobox-basic input[role=combobox]").click();
    assert.equal(await page.locator("form-check-combobox-basic").getByRole("option", { name: "Banana ripe" }).textContent(), "Banana ripe");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Refresh" }).click();
    await page.locator("form-check-combobox-basic input[role=combobox]").click();
    assert.equal(await page.locator("form-check-combobox-basic").getByRole("option", { name: "Banana golden" }).textContent(), "Banana golden");
    await page.keyboard.press("Escape");
    await page.locator("form-check-select-basic [role=combobox]").click();
    await page.getByRole("option", { name: "Banana golden" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    assert.equal(await page.locator("output").textContent(), "banana / Urgent");
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
