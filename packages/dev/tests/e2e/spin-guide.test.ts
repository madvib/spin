import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, rm, symlink, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { build } from "vite";
import { initProject } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");

async function tutorialComponent(): Promise<string> {
  const md = await readFile(
    join(repo, "apps/docs/src/content/spin-tutorial.md"),
    "utf8",
  );
  const blocks = [...md.matchAll(/```html\n([\s\S]*?)```/g)].map((m) => m[1]!);
  const component = blocks.find((b) => b.includes("<script") && b.includes("on:click"));
  assert.ok(component, "tutorial must fence one .spin example with a script and an on:click handler");
  // The tutorial spells the design-system namespace as `<brand>-ui`; this
  // project's brand is `brand`.
  return `${component.replaceAll("<brand>", "brand").trimEnd()}\n`;
}

test("the tutorial component compiles and switches tabs on click", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-guide-"));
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
    await writeFile(join(root, "spin/components/desk.spin"), await tutorialComponent());
    await writeFile(
      join(root, "src/main.ts"),
      `import "brand-ui/styles.css";\nimport "brand-ui/components";\n`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>\n<html lang="en" data-theme="brand" data-mode="light"><body>\n<acme-desk></acme-desk>\n<script type="module" src="/src/main.ts"></script></body></html>`,
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite({ prefix: "acme" })],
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
    assert.equal(
      await page.getByRole("tab", { name: "Front desk" }).getAttribute("aria-selected"),
      "true",
    );
    assert.equal(await page.getByText("3 parties waiting.").isVisible(), true);
    await page.getByRole("button", { name: "Show kitchen" }).click();
    await page.getByText("Order #4821 is on the pass.").waitFor({ state: "visible" });
    assert.equal(
      await page.getByRole("tab", { name: "Kitchen" }).getAttribute("aria-selected"),
      "true",
    );
    assert.equal(
      await page.getByRole("tab", { name: "Front desk" }).getAttribute("aria-selected"),
      "false",
    );
    await page.getByRole("tab", { name: "Front desk" }).click();
    await page.getByText("3 parties waiting.").waitFor({ state: "visible" });
    assert.equal(
      await page.getByRole("tab", { name: "Front desk" }).getAttribute("aria-selected"),
      "true",
    );
    assert.equal(
      await page.getByRole("tab", { name: "Kitchen" }).getAttribute("aria-selected"),
      "false",
    );
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
