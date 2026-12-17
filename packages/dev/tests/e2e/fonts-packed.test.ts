import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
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

async function run(cwd: string, argv: string[]): Promise<string> {
  const child = Bun.spawn(argv, { cwd, stdout: "pipe", stderr: "pipe" });
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  assert.equal(exit, 0, `${argv.join(" ")}\n${stdout}${stderr}`);
  return stdout;
}

test("a packed design-system dependency carries its pinned face and renders in the consumer", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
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
      return new Response("missing", { status: 404 });
    },
  });
  const workspace = await mkdtemp(join(tmpdir(), "spin-font-packed-ds-"));
  const consumer = await mkdtemp(join(tmpdir(), "spin-font-packed-consumer-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-packed-cache-"));
  const packDir = await mkdtemp(join(tmpdir(), "spin-font-pack-"));
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  let server: ReturnType<typeof Bun.serve> | undefined;
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    const plan = await planSetup({
      root: workspace,
      path: "packages/orbit",
      choices: {
        mode: "package",
        system: "@acme/orbit",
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
        install: "manual",
      },
    });
    assert.deepEqual(plan.conflicts, []);
    const applied = await applySetup({ reviewId: plan.reviewId });
    assert.notEqual(applied.status, "error", applied.error ?? "");
    assert.notEqual(applied.status, "stale");
    const dsRoot = join(workspace, "packages/orbit");
    await run(dsRoot, ["npm", "pack", "--pack-destination", packDir]);
    const packed = (await readdir(packDir)).find((file) => file.endsWith(".tgz"));
    assert.ok(packed !== undefined, "npm pack produced a tarball");
    const tarList = await run(packDir, ["tar", "-tzf", packed!]);
    assert.equal(tarList.includes(".woff2"), false, "the package carries metadata, not binaries");

    const extract = join(packDir, "extract");
    await mkdir(extract, { recursive: true });
    await run(packDir, ["tar", "-xzf", packed!, "-C", extract]);
    await mkdir(join(consumer, "node_modules", "@acme"), { recursive: true });
    for (const entry of await readdir(join(repo, "node_modules"))) {
      if (entry === "@acme" || entry.startsWith(".")) continue;
      await symlink(join(repo, "node_modules", entry), join(consumer, "node_modules", entry));
    }
    await rename(join(extract, "package"), join(consumer, "node_modules", "@acme", "orbit"));

    await writeFile(
      join(consumer, "package.json"),
      JSON.stringify({ name: "consumer-app", private: true, type: "module" }),
    );
    await mkdir(join(consumer, "src"), { recursive: true });
    await writeFile(
      join(consumer, "index.html"),
      '<!doctype html><html lang="en"><body><h1 id="title">Packed readiness</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
    );
    await writeFile(
      join(consumer, "spin.ts"),
      'import designSystem from "@acme/orbit";\nexport default designSystem({ brand: "daylight" });\n',
    );
    await writeFile(
      join(consumer, "src/main.ts"),
      [
        'import "@acme/orbit/styles.css";',
        'import { ui } from "@spinjs/spin";',
        'document.getElementById("title")!.className = ui({ textStyle: "display" });',
        "",
      ].join("\n"),
    );
    await build({
      root: consumer,
      configFile: false,
      logLevel: "silent",
      base: "/app/",
      plugins: [spin.vite({ studio: false })],
      build: { outDir: "dist", emptyOutDir: true },
    });
    assert.deepEqual(
      new Uint8Array(await readFile(join(consumer, "dist", "spin-fonts", `${FIXTURE_DIGEST}.woff2`))),
      fixtureBytes,
    );

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const pathname = new URL(request.url).pathname;
        if (!pathname.startsWith("/app/")) return new Response("not found", { status: 404 });
        const rel = pathname.slice("/app/".length) || "index.html";
        const file = Bun.file(join(consumer, "dist", rel));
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
  } finally {
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    server?.stop(true);
    provider.stop(true);
    await rm(workspace, { recursive: true, force: true });
    await rm(consumer, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
    await rm(packDir, { recursive: true, force: true });
  }
}, 180_000);
