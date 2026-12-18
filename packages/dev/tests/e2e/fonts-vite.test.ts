import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { build } from "vite";
import { designLanguages } from "@spinjs/theme";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");
const fixturePath = resolve(
  import.meta.dir,
  "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
);
const FIXTURE_DIGEST = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};

test("a stock design language's managed face builds, serves from its own origin, and renders", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const providerRequests: string[] = [];
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      providerRequests.push(pathname);
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes, { headers: { "content-type": "font/woff2" } });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const root = await mkdtemp(join(tmpdir(), "spin-font-build-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-build-cache-"));
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  let appServer: ReturnType<typeof Bun.serve> | undefined;
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "font-check", type: "module" }));
    await mkdir(join(root, "src"), { recursive: true });
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    await writeFile(
      join(root, "src/main.ts"),
      [
        'import "glassmorphic-ui/styles.css";',
        'import { ui } from "@spinjs/spin";',
        'document.getElementById("title")!.className = ui({ textStyle: "display" });',
        "",
      ].join("\n"),
    );
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html lang="en" data-theme="glassmorphic" data-mode="light"><body><h1 id="title">Release readiness</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { glassmorphic: { $extends: "glassmorphic" } } };\n`,
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      base: "/app/",
      plugins: [
        spin.vite({
          studio: false,
        }),
      ],
      build: { outDir: "dist", emptyOutDir: true },
    });

    const emitted = new Uint8Array(
      await readFile(join(root, "dist", "spin-fonts", `${FIXTURE_DIGEST}.woff2`)),
    );
    assert.deepEqual(emitted, fixtureBytes, "the content-hashed WOFF2 lands in dist");

    appServer = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const pathname = new URL(request.url).pathname;
        if (!pathname.startsWith("/app/")) return new Response("not found", { status: 404 });
        const rel = pathname.slice("/app/".length) || "index.html";
        const file = Bun.file(join(root, "dist", rel));
        if (!(await file.exists())) return new Response("not found", { status: 404 });
        return new Response(file, {
          headers: { "content-type": contentTypes[extname(rel)] ?? "application/octet-stream" },
        });
      },
    });

    const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      const context = await browser.newContext({ viewport: { width: 960, height: 640 } });
      const externalRequests: string[] = [];
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.hostname === "127.0.0.1") return route.continue();
        externalRequests.push(url.href);
        return route.abort();
      });
      const page = await context.newPage();
      const requests: Array<{ url: string; status: number }> = [];
      page.on("response", (response) => {
        requests.push({ url: response.url(), status: response.status() });
      });
      await page.goto(`http://127.0.0.1:${appServer.port}/app/`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.fonts.check('600 24px "Space Grotesk"'));
      const computedFamily = await page.evaluate(
        () => getComputedStyle(document.getElementById("title")!).fontFamily,
      );
      assert.ok(computedFamily.startsWith('"Space Grotesk"'), computedFamily);
      assert.deepEqual(externalRequests, [], "no third-party font origin was contacted");

      const fontRequests = requests.filter((entry) => entry.url.includes("spin-fonts"));
      assert.equal(fontRequests.length, 1, JSON.stringify(fontRequests));
      assert.equal(
        fontRequests[0]!.url,
        `http://127.0.0.1:${appServer.port}/app/spin-fonts/${FIXTURE_DIGEST}.woff2`,
      );
      assert.equal(fontRequests[0]!.status, 200);
      const servedFont = await fetch(fontRequests[0]!.url);
      assert.equal(servedFont.status, 200);
      assert.equal(servedFont.headers.get("content-type"), "font/woff2");
      assert.deepEqual(new Uint8Array(await servedFont.arrayBuffer()), fixtureBytes);
      for (const entry of requests) {
        assert.equal(new URL(entry.url).hostname, "127.0.0.1", entry.url);
      }

      const cdp = await context.newCDPSession(page);
      await cdp.send("DOM.enable");
      await cdp.send("CSS.enable");
      const documentNode = await cdp.send("DOM.getDocument", { depth: 1 });
      const { nodeId } = await cdp.send("DOM.querySelector", {
        nodeId: documentNode.root.nodeId,
        selector: "#title",
      });
      const platform = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
      assert.ok(
        platform.fonts.some(
          (font) => font.familyName.startsWith("Space Grotesk") && font.isCustomFont,
        ),
        JSON.stringify(platform.fonts),
      );
      assert.deepEqual(providerRequests, ["/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2"]);
    } finally {
      await browser.close();
    }
  } finally {
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    appServer?.stop(true);
    provider.stop(true);
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);
