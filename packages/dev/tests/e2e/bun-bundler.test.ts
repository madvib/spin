import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { initProject } from "@spinjs/server/project";

const repo = resolve(import.meta.dir, "../../../..");

test("Bun builds a theme-backed utility that styles the application", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-bun-build-"));
  try {
    await mkdir(join(root, "src"));
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const initialized = await initProject({
      root,
      name: "demo",
      prefix: "demo",
      language: "minimal",
      bundler: "bun",
    });
    assert.equal(initialized.error, null, initialized.error ?? "");
    await mkdir(join(root, "spin/components"), { recursive: true });
    await writeFile(
      join(root, "spin/components/notice.spin"),
      '<button type="button">Compiled notice</button>',
    );
    await writeFile(
      join(root, "src/main.ts"),
      'import "spin/styles.css";\nimport "spin/components";\nimport { ui } from "@spinjs/components/styles";\ndocument.querySelector("main")!.className = ui({ padding: 16 });\n',
    );
    const html =
      '<link rel="stylesheet" href="/main.css"><script type="module" src="/main.js"></script><main>Bun application <demo-notice></demo-notice></main>';
    await writeFile(join(root, "src/index.html"), html);
    await writeFile(
      join(root, "build.ts"),
      `import { plugins } from "./spin.config.ts";
const result = await Bun.build({ entrypoints: ["./src/main.ts"], outdir: "./dist", target: "browser", plugins });
if (!result.success) { for (const log of result.logs) console.error(log); process.exit(1); }
`,
    );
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
    assert.equal(exit, 0, stdout + stderr);
    const css = await readFile(join(root, "dist/main.css"), "utf8");
    const js = await readFile(join(root, "dist/main.js"), "utf8");
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        const path = new URL(req.url).pathname;
        if (path === "/main.css")
          return new Response(css, { headers: { "content-type": "text/css" } });
        if (path === "/main.js")
          return new Response(js, { headers: { "content-type": "text/javascript" } });
        return new Response(html, { headers: { "content-type": "text/html" } });
      },
    });
    try {
      const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
      try {
        const page = await browser.newPage();
        await page.goto(server.url.href);
        const main = page.getByRole("main");
        assert.equal(await main.textContent(), "Bun application Compiled notice");
        assert.equal(
          await page.getByRole("button", { name: "Compiled notice" }).textContent(),
          "Compiled notice",
        );
        assert.equal(await main.evaluate((element) => getComputedStyle(element).padding), "16px");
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
    const invalid = Bun.spawn([process.execPath, "build.ts"], {
      cwd: root,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [invalidExit, invalidOut, invalidErr] = await Promise.all([
      invalid.exited,
      new Response(invalid.stdout).text(),
      new Response(invalid.stderr).text(),
    ]);
    assert.equal(invalidExit, 1, invalidOut + invalidErr);
    assert.match(invalidOut + invalidErr, /"huge"/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
