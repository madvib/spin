import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { initProject } from "@spinjs/server/project";

const repo = resolve(import.meta.dir, "../../../..");
const cssPlugin = `const css = {
  name: "test-css",
  transform(code, id) {
    if (id.endsWith(".css")) return {
      code: 'const style=document.createElement("style"); style.textContent=' + JSON.stringify(code) + '; document.head.appendChild(style);',
      map: null,
    };
  },
};`;
const scripts = {
  esbuild: `import { build } from "esbuild";
import { plugins } from "./spin.config.ts";
await build({ entryPoints: ["src/main.ts"], bundle: true, outdir: "dist", plugins });`,
  rollup: `import { rollup } from "rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import esbuild from "rollup-plugin-esbuild";
import config from "./rollup.config.mjs";
${cssPlugin}
const bundle = await rollup({ input: "src/main.ts", plugins: [...config.plugins, css, nodeResolve(), esbuild()] });
await bundle.write({ file: "dist/main.js", format: "es" });`,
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
} as const;

for (const host of Object.keys(scripts) as (keyof typeof scripts)[]) {
  const script = scripts[host];
  test(`${host} builds initialized themes and components and rejects invalid classes`, async () => {
    const root = await mkdtemp(join(tmpdir(), `spin-${host}-build-`));
    try {
      await mkdir(join(root, "src"));
      await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
      const initialized = await initProject({
        root,
        name: "demo",
        prefix: "demo",
        language: "minimal",
        bundler: host,
      });
      assert.equal(initialized.error, null, initialized.error ?? "");
      await mkdir(join(root, "spin/components"), { recursive: true });
      await mkdir(join(root, "spin/components/actions"), { recursive: true });
      await writeFile(
        join(root, "spin/components/actions/mark.action.ts"),
        `import { createAction } from "@spinjs/components/actions";
export const mark = createAction<{ active: boolean }>((node, value) => { node.setAttribute("data-active", String(value.active)); });`,
      );
      await writeFile(
        join(root, "spin/components/notice.spin"),
        '<button type="button" use:mark={{ active: true }}>Compiled notice</button>',
      );
      await writeFile(
        join(root, "src/main.ts"),
        'import "spin/styles.css";\nimport "spin/components";\nimport { ui } from "@spinjs/components/styles";\ndocument.querySelector("main")!.className = ui({ padding: 16 });\n',
      );
      const html = '<main>Application <demo-notice></demo-notice></main>';
      await writeFile(join(root, "src/index.html"), html);
      await writeFile(join(root, "build.ts"), script);
      const run = async () => {
        const proc = Bun.spawn([process.execPath, "build.ts"], {
          cwd: root,
          stdout: "pipe",
          stderr: "pipe",
        });
        const [exit, stdout, stderr] = await Promise.all([
          proc.exited,
          new Response(proc.stdout).text(),
          new Response(proc.stderr).text(),
        ]);
        return { exit, output: stdout + stderr };
      };
      const built = await run();
      assert.equal(built.exit, 0, built.output);
      const js = await readFile(join(root, "dist/main.js"), "utf8");
      const css = host === "esbuild" ? await readFile(join(root, "dist/main.css"), "utf8") : "";
      const server = Bun.serve({
        port: 0,
        fetch(req) {
          const path = new URL(req.url).pathname;
          if (path === "/main.js")
            return new Response(js, { headers: { "content-type": "text/javascript" } });
          if (path === "/main.css")
            return new Response(css, { headers: { "content-type": "text/css" } });
          return new Response(
            `<link rel="stylesheet" href="/main.css"><script type="module" src="/main.js"></script>${html}`,
            { headers: { "content-type": "text/html" } },
          );
        },
      });
      try {
        const browser = await chromium.launch({
          args: ["--no-sandbox", "--disable-dev-shm-usage"],
        });
        try {
          const page = await browser.newPage();
          await page.goto(server.url.href);
          assert.equal(
            await page.getByRole("button", { name: "Compiled notice" }).textContent(),
            "Compiled notice",
          );
          assert.equal(
            await page.getByRole("button", { name: "Compiled notice" }).getAttribute("data-active"),
            "true",
          );
          assert.equal(
            await page.getByRole("main").evaluate((element) => getComputedStyle(element).padding),
            "16px",
          );
        } finally {
          await browser.close();
        }
      } finally {
        await server.stop(true);
      }
      await writeFile(
        join(root, "src/main.ts"),
        'import "spin/styles.css";\nimport "spin/components";\nimport { ui } from "@spinjs/components/styles";\ndocument.querySelector("main")!.className = ui({ padding: "huge" });\n',
      );
      const invalid = await run();
      assert.equal(invalid.exit, 1, invalid.output);
      assert.match(invalid.output, /"huge"/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 120_000);
}
