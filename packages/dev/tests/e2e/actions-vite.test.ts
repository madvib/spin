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

test("custom and built-in use: actions wire through the real Vite pipeline", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-actions-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "action-check", type: "module" }),
    );
    await mkdir(join(root, "src"), { recursive: true });
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const made = await initProject({ root, name: "brand", language: "editorial", bundler: "vite" });
    assert.equal(made.error, null, made.error ?? "");
    await mkdir(join(root, "spin/components/actions"), { recursive: true });
    await writeFile(
      join(root, "spin/components/actions/mark-busy.action.ts"),
      `import { createAction } from "@spinjs/spin";\n\nexport const markBusy = createAction<{ busy: boolean }>((node, param) => {\n  const apply = (next: { busy: boolean }): void => {\n    node.setAttribute("aria-busy", String(next.busy));\n  };\n  apply(param);\n  return { update: apply };\n});\n`,
    );
    await writeFile(
      join(root, "spin/components/demo.spin"),
      `<div id="kebab" use:mark-busy={{ busy: true }}><span>kebab</span></div>\n<div id="camel" use:markBusy={{ busy: true }}><span>camel</span></div>\n`,
    );
    await writeFile(
      join(root, "spin/components/probe.spin"),
      `<script lang="ts">\nimport { ui } from "@spinjs/spin";\nimport { tabs } from "@spinjs/spin/machines";\nimport { tokens } from "brand-ui/tokens";\n\nconst t = tabs({\n  items: [\n    { value: "tab1", label: "Overview", content: "Fleet health at a glance." },\n    { value: "tab2", label: "Deployments", content: "Deploy #4821 is live on checkout-api." },\n  ],\n  defaultValue: "tab1",\n});\n</script>\n<div use:dismissable={{ armedByFrame: false, onEscape: () => t.select("tab2") }}>\n  <div {...t.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>\n    <div {...t.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }) })}>\n      <template for={t.items} as={row} key={row.value}>\n        <button {...t.Trigger(row, {\n          base: ui({ borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" }),\n          selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),\n          notSelected: ui({ color: tokens.color.text_muted }),\n        })}>{row.label}</button>\n      </template>\n    </div>\n    <template for={t.items} as={row} key={row.value}>\n      <p {...t.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>\n    </template>\n  </div>\n  <div id="busy-toggle" use:mark-busy={{ busy: t.value === "tab1" }}><span>toggle</span></div>\n</div>\n`,
    );
    await mkdir(join(root, "spin/components/override/actions"), { recursive: true });
    await writeFile(
      join(root, "spin/components/override/actions/dismissable.action.ts"),
      `import { createAction } from "@spinjs/spin";\n\nexport const dismissable = createAction<unknown>((node) => {\n  node.setAttribute("data-local-dismissable", "true");\n  return {};\n});\n`,
    );
    await writeFile(
      join(root, "spin/components/override/action-check-override.spin"),
      `<div id="local" use:dismissable={{ armedByFrame: false }}><span>override</span></div>\n`,
    );
    await writeFile(
      join(root, "src/main.ts"),
      `import "brand-ui/styles.css";\nimport "brand-ui/components";\n`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>\n<html lang="en" data-theme="brand" data-mode="light"><body>\n<action-check-demo></action-check-demo>\n<action-check-probe></action-check-probe>\n<action-check-override></action-check-override>\n<script type="module" src="/src/main.ts"></script></body></html>`,
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { brand: { $extends: "minimal" } }, prefix: "action-check" };\n`,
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
    assert.equal(
      await page.evaluate(() => document.querySelector("action-check-demo #kebab")!.getAttribute("aria-busy")),
      "true",
    );
    assert.equal(
      await page.evaluate(() => document.querySelector("action-check-demo #camel")!.getAttribute("aria-busy")),
      "true",
    );
    assert.equal(
      await page.evaluate(() => document.querySelector("action-check-probe #busy-toggle")!.getAttribute("aria-busy")),
      "true",
    );
    assert.equal(
      await page.evaluate(() => document.querySelector("action-check-override #local")!.getAttribute("data-local-dismissable")),
      "true",
    );
    assert.equal(
      await page.getByRole("tab", { name: "Deployments" }).getAttribute("aria-selected"),
      "false",
    );
    assert.equal(await page.getByText("Deploy #4821 is live on checkout-api.").isHidden(), true);
    await page.keyboard.press("Escape");
    await page.getByText("Deploy #4821 is live on checkout-api.").waitFor({ state: "visible" });
    assert.equal(
      await page.getByRole("tab", { name: "Deployments" }).getAttribute("aria-selected"),
      "true",
    );
    assert.equal(await page.getByText("Fleet health at a glance.").isHidden(), true);
    assert.equal(
      await page.evaluate(() => document.querySelector("action-check-probe #busy-toggle")!.getAttribute("aria-busy")),
      "false",
    );
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
