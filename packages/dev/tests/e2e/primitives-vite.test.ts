import { test } from "bun:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { chromium } from "playwright-core";
import { build } from "vite";
import { PRIMITIVE_SHEETS, transformSheetToClassMode } from "@spinjs/primitives/sheets";
import { copyProjectPrimitive, initProject } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};



async function serve(root: string): Promise<{ server: Server; url: string }> {
  const server = createServer(async (req, res) => {
    const path = (req.url ?? "/").split("?")[0]!;
    const file = join(root, "dist", path === "/" ? "index.html" : path);
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(
    address !== null && typeof address !== "string",
    "the preview server has a port",
  );
  return { server, url: `http://127.0.0.1:${address.port}/` };
}

test("translate utilities compose their axes and negate exactly once through Vite", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-translate-vite-"));
  let server: Server | undefined;
  try {
    await mkdir(join(root, "src"), { recursive: true });
    const made = await initProject({
      root,
      name: "brand",
      language: "minimal",
      bundler: "vite",
    });
    assert.equal(made.error, null, made.error ?? "");
    await writeFile(
      join(root, "src", "main.ts"),
      [
        'import "spin/styles.css";',
        'import { mul, pct, translate, translateX, ui } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "@spinjs/theme/tokens";',
        "const paint = (id: string, cls: string): void => {",
        "  document.getElementById(id)?.classList.add(...cls.split(\" \"));",
        "};",
        "paint(\"host\", ui({ position: \"relative\", height: tokens.spacing[64], width: tokens.spacing[64] }));",
        "const box = ui({ position: \"absolute\", insetInlineStart: 0, top: 0, height: tokens.spacing[16], width: tokens.spacing[16] });",
        "paint(\"negative-x\", `${box} ${ui({ translate: translateX(pct(-100)) })}`);",
        "paint(\"half-y\", `${box} ${ui({ translate: translate(0, pct(50)) })}`);",
        "paint(\"composed\", `${box} ${ui({ translate: translate(tokens.spacing[4], mul(tokens.spacing[4], -1)) })}`);",
        "paint(\"parent\", `${box} ${ui({ translate: translateX(tokens.spacing[4]) })}`);",
        "paint(\"child\", ui({ height: tokens.spacing[4], width: tokens.spacing[4], translate: translate(0, tokens.spacing[4]) }));",
        "paint(\"plain-y\", ui({ translate: translate(0, tokens.spacing[4]) }));",
        "",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(root, "index.html"),
      [
        '<!doctype html><html><head><meta charset="utf-8">',
        '<script type="module" src="/src/main.ts"></script></head><body>',
        '<div id="host">',
        '<div id="negative-x"></div>',
        '<div id="half-y"></div>',
        '<div id="composed"></div>',
        '<div id="parent">',
        '<div id="child"></div>',
        "</div>",
        '<div id="plain-y"></div>',
        "</div></body></html>\n",
      ].join(""),
      "utf8",
    );

    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite()],
      build: { outDir: "dist", emptyOutDir: true },
    });

    const preview = await serve(root);
    server = preview.server;
    const browser = await chromium.launch({
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    try {
      const page = await browser.newPage();
      await page.goto(preview.url, { waitUntil: "load" });
      await page.waitForFunction(
        () =>
          getComputedStyle(document.getElementById("half-y")!).translate !==
          "none",
      );
      const offsets = await page.evaluate(() => {
        const host = document.getElementById("host")!;
        const origin = host.getBoundingClientRect();
        const token = document.createElement("div");
        token.style.width = "var(--spacing-4)";
        host.append(token);
        const spacing = token.getBoundingClientRect().width;
        token.remove();
        const offset = (id: string) => {
          const box = document.getElementById(id)!.getBoundingClientRect();
          return { x: box.left - origin.left, y: box.top - origin.top };
        };
        const parent = document
          .getElementById("parent")!
          .getBoundingClientRect();
        const child = document.getElementById("child")!.getBoundingClientRect();
        return {
          spacing,
          negativeX: offset("negative-x"),
          halfY: offset("half-y"),
          composed: offset("composed"),
          child: { x: child.left - parent.left, y: child.top - parent.top },
          plainY: offset("plain-y"),
        };
      });

      assert.deepEqual(offsets.negativeX, { x: -64, y: 0 });
      assert.deepEqual(offsets.halfY, { x: 0, y: 32 });
      assert.deepEqual(offsets.composed, {
        x: offsets.spacing,
        y: -offsets.spacing,
      });
      assert.deepEqual(offsets.child, { x: 0, y: offsets.spacing });
      assert.deepEqual(offsets.plainY, { x: 0, y: offsets.spacing });
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);


