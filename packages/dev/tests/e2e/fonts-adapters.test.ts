import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { initProject } from "@spinjs/server/project";

const repo = resolve(import.meta.dir, "../../../..");
const fixturePath = resolve(
  import.meta.dir,
  "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
);
const FIXTURE_DIGEST = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};

const cssPlugin = `const css = {
  name: "test-css",
  transform(code, id) {
    if (id.endsWith(".css")) return {
      code: 'const style=document.createElement("style"); style.textContent=' + JSON.stringify(code) + '; document.head.appendChild(style);',
      map: null,
    };
  },
};`;

const SCRIPTS: Record<
  "esbuild" | "rollup" | "rolldown" | "webpack" | "rspack" | "bun",
  string
> = {
  esbuild: `import { build } from "esbuild";
import { plugins } from "./spin.config.ts";
await build({ entryPoints: ["src/main.ts"], bundle: true, outdir: "dist", plugins });`,
  rollup: `import { rollup } from "rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import esbuild from "rollup-plugin-esbuild";
import config from "./rollup.config.mjs";
${cssPlugin}
const bundle = await rollup({ input: "src/main.ts", plugins: [...config.plugins, css, nodeResolve(), esbuild()] });
await bundle.write({ file: "dist/main.js", format: "es" });
for (const item of bundle.getTimings?.() ?? []) void item;`,
  rolldown: `import { rolldown } from "rolldown";
import config from "./rolldown.config.ts";
${cssPlugin}
const bundle = await rolldown({ input: "src/main.ts", moduleTypes: { ".css": "js" }, plugins: [...config.plugins, css] });
await bundle.write({ file: "dist/main.js", format: "es" });`,
  webpack: `import webpack from "webpack";
import config from "./webpack.config.mjs";
const compiler = webpack({ ...config, mode: "production", entry: "./src/main.ts", output: { path: process.cwd() + "/dist", filename: "main.js" }, resolve: { extensions: [".ts", ".js"] }, module: { rules: [{ test: /\\.css$/, use: ["style-loader", { loader: "css-loader", options: { url: false } }] }, { test: /\\.ts$/, use: "esbuild-loader" }] } });
await new Promise((resolve, reject) => compiler.run((err, stats) => { if (err) reject(err); else if (stats.hasErrors()) reject(new Error(stats.toString({ all: false, errors: true }))); else resolve(); }));
await new Promise((resolve, reject) => compiler.close((err) => err ? reject(err) : resolve()));`,
  rspack: `import { rspack } from "@rspack/core";
import config from "./rspack.config.ts";
const compiler = rspack({ ...config, mode: "production", entry: "./src/main.ts", output: { path: process.cwd() + "/dist", filename: "main.js" }, resolve: { extensions: [".ts", ".js"] }, module: { rules: [{ test: /\\.css$/, use: ["style-loader", { loader: "css-loader", options: { url: false } }] }, { test: /\\.ts$/, use: "esbuild-loader" }] } });
await new Promise((resolve, reject) => compiler.run((err, stats) => { if (err) reject(err); else if (stats.hasErrors()) reject(new Error(stats.toString({ all: false, errors: true }))); else resolve(); }));
await new Promise((resolve, reject) => compiler.close((err) => err ? reject(err) : resolve()));`,
  bun: `import { plugins } from "./spin.config.ts";
const result = await Bun.build({ entrypoints: ["./src/main.ts"], outdir: "./dist", target: "browser", plugins });
if (!result.success) { for (const log of result.logs) console.error(log); process.exit(1); }`,
};

test("managed faces build and render through every bundler adapter", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const providerRequests: string[] = [];
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      providerRequests.push(pathname);
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes as unknown as BodyInit, {
          headers: { "content-type": "font/woff2" },
        });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  try {
    for (const host of Object.keys(SCRIPTS) as (keyof typeof SCRIPTS)[]) {
      const root = await mkdtemp(join(tmpdir(), `spin-font-${host}-`));
      const cacheDir = await mkdtemp(join(tmpdir(), `spin-font-${host}-cache-`));
      const priorCache = process.env["SPIN_FONT_CACHE"];
      process.env["SPIN_FONT_CACHE"] = cacheDir;
      providerRequests.length = 0;
      let server: ReturnType<typeof Bun.serve> | undefined;
      try {
        await mkdir(join(root, "src"), { recursive: true });
        await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
        const initialized = await initProject({
          root,
          name: "demo",
          prefix: "demo",
          language: "glassmorphic",
          bundler: host,
        });
        assert.equal(initialized.error, null, `${host}: ${initialized.error ?? ""}`);
        await writeFile(
          join(root, "src/main.ts"),
          [
            'import "demo-ui/styles.css";',
            'import { ui } from "@spinjs/spin";',
            'document.getElementById("title")!.className = ui({ textStyle: "display" });',
            "",
          ].join("\n"),
        );
        await writeFile(
          join(root, "index.html"),
          '<!doctype html><html lang="en"><body><h1 id="title">Adapter font</h1></body></html>\n',
        );
        await writeFile(join(root, "build.ts"), SCRIPTS[host]);
        const proc = Bun.spawn([process.execPath, "build.ts"], {
          cwd: root,
          stdout: "pipe",
          stderr: "pipe",
          env: process.env,
        });
        const [exitCode, stdout, stderr] = await Promise.all([
          proc.exited,
          new Response(proc.stdout).text(),
          new Response(proc.stderr).text(),
        ]);
        assert.equal(exitCode, 0, `${host} build failed\n${stdout}${stderr}`);
        const hasCss = await Bun.file(join(root, "dist", "main.css")).exists();
        server = Bun.serve({
          hostname: "127.0.0.1",
          port: 0,
          async fetch(request) {
            const pathname = new URL(request.url).pathname;
            if (pathname === "/") {
              return new Response(
                `<!doctype html><html lang="en"><head>${hasCss ? '<link rel="stylesheet" href="/main.css">' : ""}</head><body><main><h1 id="title">Adapter font</h1><script type="module" src="/main.js"></script></body></html>`,
                { headers: { "content-type": "text/html; charset=utf-8" } },
              );
            }
            const file = Bun.file(join(root, "dist", pathname.replace(/^\/+/, "")));
            if (!(await file.exists())) return new Response("not found", { status: 404 });
            return new Response(file, {
              headers: { "content-type": MIME[extname(pathname)] ?? "application/octet-stream" },
            });
          },
        });
        const page = await browser.newPage();
        const fontResponses: Array<{ url: string; status: number }> = [];
        page.on("response", (response) => {
          if (response.url().endsWith(".woff2")) {
            fontResponses.push({ url: response.url(), status: response.status() });
          }
        });
        await page.goto(`http://127.0.0.1:${server.port}/`);
        await page.waitForFunction(
          () =>
            [...document.fonts].some(
              (face) => face.family === "Space Grotesk" && face.status === "loaded",
            ),
          { timeout: 15_000 },
        );
        assert.equal(fontResponses.length, 1, `${host}: ${JSON.stringify(fontResponses)}`);
        assert.equal(fontResponses[0]!.status, 200);
        const fontUrl = new URL(fontResponses[0]!.url);
        assert.equal(fontUrl.origin, `http://127.0.0.1:${server.port}`);
        const servedFont = await fetch(fontResponses[0]!.url);
        assert.equal(servedFont.status, 200);
        assert.equal(servedFont.headers.get("content-type"), "font/woff2");
        assert.deepEqual(new Uint8Array(await servedFont.arrayBuffer()), fixtureBytes);
        const emittedFont = join(root, "dist", fontUrl.pathname.replace(/^\/+/, ""));
        assert.deepEqual(new Uint8Array(await readFile(emittedFont)), fixtureBytes);
        if (host !== "esbuild") {
          assert.deepEqual(
            new Uint8Array(await readFile(join(root, "dist", "spin-fonts", `${FIXTURE_DIGEST}.woff2`))),
            fixtureBytes,
            `${host} emitted the content-hashed WOFF2`,
          );
        }
        const cdp = await page.context().newCDPSession(page);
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
          `${host}: ${JSON.stringify(platform.fonts)}`,
        );
        assert.deepEqual(providerRequests, [
          "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2",
        ]);
        await page.close();
      } finally {
        server?.stop(true);
        if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
        else process.env["SPIN_FONT_CACHE"] = priorCache;
        await rm(root, { recursive: true, force: true });
        await rm(cacheDir, { recursive: true, force: true });
      }
    }
  } finally {
    await browser.close();
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    provider.stop(true);
  }
}, 300_000);
