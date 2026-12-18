import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { build } from "vite";
import { initProject } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");

const component = `<script lang="ts">
import { pagination } from "@spinjs/spin/machines";

const Number = pagination({ count: 100, pageSize: 10 });
</script>

<div>
  <p>Page {Number.page} of {Number.totalPages} (max {Math.max(Number.page, 1)})</p>
  <button on:click={() => Number.setPage(4)}>Fourth</button>
</div>
`;

test("a template binding can use the name of a JavaScript global", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-globals-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "acme", type: "module" }),
    );
    await mkdir(join(root, "src"), { recursive: true });
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const made = await initProject({ root, prefix: "acme", name: "brand", language: "editorial", bundler: "vite" });
    assert.equal(made.error, null, made.error ?? "");
    await mkdir(join(root, "spin/components"), { recursive: true });
    await writeFile(join(root, "spin/components/shadow.spin"), `${component.trimEnd()}\n`);
    await writeFile(
      join(root, "src/main.ts"),
      `import "brand-ui/styles.css";\nimport "brand-ui/components";\n`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>\n<html lang="en" data-theme="brand" data-mode="light"><body>\n<acme-shadow></acme-shadow>\n<script type="module" src="/src/main.ts"></script></body></html>`,
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { brand: { $extends: "minimal" } }, prefix: "acme" };\n`,
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite({})],
    });
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(request) {
        const url = new URL(request.url);
        if (url.pathname === "/favicon.ico") return new Response("not found", { status: 404 });
        const file = Bun.file(join(root, "dist", url.pathname === "/" ? "index.html" : url.pathname));
        const contentType = url.pathname.endsWith(".js")
          ? "text/javascript"
          : url.pathname.endsWith(".css")
            ? "text/css"
            : "text/html";
        return new Response(file, { headers: { "content-type": contentType } });
      },
    });
    browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`http://127.0.0.1:${server.port}/`);
    assert.equal(await page.getByText("Page 1 of 10 (max 1)").isVisible(), true);
    await page.getByRole("button", { name: "Fourth" }).click();
    await page.getByText("Page 4 of 10 (max 4)").waitFor({ state: "visible" });
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
