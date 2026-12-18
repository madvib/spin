import { test } from "bun:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { build } from "vite";
import { applySetup, planSetup } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");
const fixturePath = resolve(
  import.meta.dir,
  "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
);
const FIXTURE_DIGEST = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";
const FRAUNCES_FIXTURE = resolve(
  import.meta.dir,
  "../../../server/tests/fixtures/fontsource/fraunces-latin-wght-normal.woff2",
);
const SPACE_GROTESK_FONT = {
  family: "Space Grotesk",
  weight: "300 700",
  style: "normal",
  display: "swap",
  unicodeRange:
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  source: {
    provider: "fontsource",
    id: "space-grotesk",
    release: "5.3.1",
    subset: "latin",
    axes: ["wght"],
    file: "latin-wght-normal.woff2",
    integrity: "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=",
    license: {
      spdx: "OFL-1.1",
      source: "https://api.fontsource.org/v1/fonts/space-grotesk",
    },
  },
};

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};

test("guided setup saves a pinned face and the generated app builds and renders it", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const frauncesBytes = new Uint8Array(await readFile(FRAUNCES_FIXTURE));
  const frauncesDigest = createHash("sha256").update(frauncesBytes).digest("hex");
  const frauncesIntegrity = `sha256-${createHash("sha256").update(frauncesBytes).digest("base64")}`;
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes as unknown as BodyInit, {
          headers: { "content-type": "font/woff2" },
        });
      }
      if (pathname === "/fontsource/fraunces:vf@5.3.2/latin-wght-normal.woff2") {
        return new Response(frauncesBytes as unknown as BodyInit, {
          headers: { "content-type": "font/woff2" },
        });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const root = await mkdtemp(join(tmpdir(), "spin-font-setup-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-setup-cache-"));
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  let server: ReturnType<typeof Bun.serve> | undefined;
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    await writeFile(
      join(root, "package.json"),
      JSON.stringify(
        {
          name: "panel-app",
          private: true,
          type: "module",
          scripts: { build: "vite build" },
          dependencies: { vite: "^8.0.0" },
        },
        null,
        2,
      ),
    );
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html lang="en"><body><h1 id="title">Release readiness</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
    );
    await writeFile(join(root, "src/main.ts"), "console.log('panel');\n");
    const plan = await planSetup({
      root,
      choices: {
        mode: "app",
        system: "orbit",
        brand: "daylight",
        preset: "material",
        type: {
          display: { stack: '"Space Grotesk", sans-serif', font: SPACE_GROTESK_FONT },
        },
        primitives: { names: [], explicit: true },
        components: [],
        linter: "none",
        skill: false,
        brandSkill: false,
        mcp: false,
        wiring: { stylesheet: "skip" },
        install: "manual",
      },
    });
    assert.deepEqual(plan.conflicts, []);
    const applied = await applySetup({ reviewId: plan.reviewId });
    assert.notEqual(applied.status, "error", applied.error ?? "");
    assert.notEqual(applied.status, "stale", "plan stayed fresh");
    const tokens = JSON.parse(
      await readFile(join(root, "spin/daylight/tokens.json"), "utf8"),
    ) as {
      $extends?: string;
      $extensions?: { spin?: { fonts?: unknown[] } };
      font?: { family?: Record<string, { $value?: string }> };
    };
    assert.equal(tokens.$extends, "material");
    assert.deepEqual(tokens.$extensions?.spin?.fonts, [SPACE_GROTESK_FONT]);
    assert.equal(tokens.font?.family?.heading?.$value, '"Space Grotesk", sans-serif');

    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    await writeFile(
      join(root, "src/main.ts"),
      [
        'import "orbit/styles.css";',
        'import { ui } from "@spinjs/spin";',
        'document.getElementById("title")!.className = ui({ textStyle: "display" });',
        "",
      ].join("\n"),
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      base: "/app/",
      plugins: [spin.vite({ studio: false })],
      build: { outDir: "dist", emptyOutDir: true },
    });
    const emittedPath = join(root, "dist", "spin-fonts", `${FIXTURE_DIGEST}.woff2`);
    assert.deepEqual(new Uint8Array(await readFile(emittedPath)), fixtureBytes);

    server = Bun.serve({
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
      const context = await browser.newContext();
      const external: string[] = [];
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.hostname === "127.0.0.1") return route.continue();
        external.push(url.href);
        return route.abort();
      });
      const page = await context.newPage();
      const fontUrls: string[] = [];
      page.on("response", (response) => {
        if (response.url().includes("spin-fonts")) fontUrls.push(response.url());
      });
      await page.goto(`http://127.0.0.1:${server.port}/app/`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.fonts.check('600 24px "Space Grotesk"'));
      assert.deepEqual(external, []);
      assert.deepEqual(fontUrls, [
        `http://127.0.0.1:${server.port}/app/spin-fonts/${FIXTURE_DIGEST}.woff2`,
      ]);
      assert.ok(
        (await page.evaluate(() => getComputedStyle(document.getElementById("title")!).fontFamily))
          .startsWith('"Space Grotesk"'),
      );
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
    } finally {
      await browser.close();
    }

    const tokensPath = join(root, "spin/daylight/tokens.json");
    const edited = JSON.parse(await readFile(tokensPath, "utf8")) as {
      font: { family: Record<string, { $value: string }> };
      $extensions: { spin: { fonts: Array<Record<string, unknown>> } };
    };
    edited.font.family["heading"]!["$value"] = '"Fraunces", serif';
    edited.font.family["display"]!["$value"] = '"Fraunces", serif';
    edited.$extensions.spin.fonts.push({
      family: "Fraunces",
      weight: "300 900",
      style: "normal",
      display: "swap",
      unicodeRange: SPACE_GROTESK_FONT.unicodeRange,
      source: {
        provider: "fontsource",
        id: "fraunces",
        release: "5.3.2",
        subset: "latin",
        axes: ["wght"],
        file: "latin-wght-normal.woff2",
        integrity: frauncesIntegrity,
        license: {
          spdx: "OFL-1.1",
          source: "https://api.fontsource.org/v1/fonts/fraunces",
        },
      },
    });
    await writeFile(tokensPath, `${JSON.stringify(edited, null, 2)}\n`);
    assert.deepEqual(
      edited.$extensions.spin.fonts.map((font) => font["family"]),
      ["Space Grotesk", "Fraunces"],
      "the sparse edit keeps the sibling face declaration",
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      base: "/app/",
      plugins: [spin.vite({ studio: false })],
      build: { outDir: "dist", emptyOutDir: true },
    });
    assert.deepEqual(await readdir(join(root, "dist", "spin-fonts")), [
      `${frauncesDigest}.woff2`,
    ]);
    const browser2 = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      const context2 = await browser2.newContext();
      const page2 = await context2.newPage();
      const fontUrls2: string[] = [];
      page2.on("response", (response) => {
        if (response.url().includes("spin-fonts")) fontUrls2.push(response.url());
      });
      await page2.goto(`http://127.0.0.1:${server.port}/app/`);
      await page2.evaluate(() => document.fonts.ready);
      await page2.waitForFunction(() => document.fonts.check('600 24px "Fraunces"'));
      assert.deepEqual(fontUrls2, [
        `http://127.0.0.1:${server.port}/app/spin-fonts/${frauncesDigest}.woff2`,
      ]);
      const cdp2 = await context2.newCDPSession(page2);
      await cdp2.send("DOM.enable");
      await cdp2.send("CSS.enable");
      const documentNode2 = await cdp2.send("DOM.getDocument", { depth: 1 });
      const { nodeId: nodeId2 } = await cdp2.send("DOM.querySelector", {
        nodeId: documentNode2.root.nodeId,
        selector: "#title",
      });
      const platform2 = await cdp2.send("CSS.getPlatformFontsForNode", { nodeId: nodeId2 });
      assert.ok(
        platform2.fonts.some(
          (font) => font.familyName.startsWith("Fraunces") && font.isCustomFont,
        ),
        JSON.stringify(platform2.fonts),
      );
    } finally {
      await browser2.close();
    }
  } finally {
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    server?.stop(true);
    provider.stop(true);
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 180_000);
