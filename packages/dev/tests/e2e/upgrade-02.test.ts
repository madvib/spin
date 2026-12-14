import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { chromium } from "playwright-core";
import manifest from "../../package.json";

const repo = resolve(import.meta.dir, "../../../..");
const oldTarballs = resolve(repo, process.env.SPIN_02_TARBALL_DIR ?? "dist-tarballs");
const newTarballs = resolve(repo, process.env.SPIN_TARBALL_DIR ?? "dist-tarballs");

async function run(root: string, command: string[]): Promise<void> {
  const child = Bun.spawn(command, { cwd: root, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => child.kill(), 120_000);
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]).finally(() => clearTimeout(timer));
  assert.equal(code, 0, `${command.join(" ")}\n${stdout}${stderr}`);
}

async function selectFruit(root: string): Promise<void> {
  const dist = join(root, "dist");
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      const file = path === "/" ? "index.html" : path.slice(1);
      const contentType = file.endsWith(".js")
        ? "application/javascript"
        : file.endsWith(".css")
          ? "text/css"
          : "text/html";
      return new Response(Bun.file(join(dist, file)), { headers: { "content-type": contentType } });
    },
  });
  try {
    const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      const page = await browser.newPage();
      await page.goto(server.url.href);
      const select = page.getByRole("combobox", { name: "Produce" });
      await select.click();
      await page.getByRole("option", { name: "Banana" }).click();
      assert.match(await select.innerText(), /Banana/);
    } finally {
      await browser.close();
    }
  } finally {
    await server.stop(true);
  }
}

test("a customized 0.2 select remains interactive after migrating to 0.3", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-upgrade-02-"));
  const component = (dir: string, version: string, name: string) =>
    join(dir, `spinjs-${name}-${version}.tgz`);
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "upgrade-check", private: true, type: "module" }),
    );
    await mkdir(join(root, "src"));
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html><body><upgrade-check-select-basic></upgrade-check-select-basic><script type="module" src="/src/main.js"></script></body></html>',
    );
    await writeFile(
      join(root, "src/main.js"),
      'import "spin/styles.css";\nimport "spin/components";\n',
    );
    await run(root, [
      "npm",
      "install",
      "--no-audit",
      "--no-fund",
      "vite@8",
      component(oldTarballs, "0.2.0-alpha.2", "components"),
      component(oldTarballs, "0.2.0-alpha.2", "dev"),
    ]);
    const spin = join(root, "node_modules/.bin/spin");
    await run(root, [
      spin,
      "init",
      "--yes",
      "--bundler",
      "vite",
      "--linter",
      "none",
      "--prefix",
      "upgrade-check",
    ]);
    await run(root, [spin, "component", "copy", "select", "basic"]);
    const oldComponent = join(root, "src/lib/components/select/basic.html");
    const oldText = await readFile(oldComponent, "utf8");
    await writeFile(
      oldComponent,
      oldText
        // 0.2 predates the @spinjs/runtime rename: its components package
        // (and the machine exports) live under @spinjs/components.
        .replace("../select.presentation.js", "@spinjs/components")
        .replace(">Fruit</label>", ">Produce</label>"),
    );
    await run(root, [join(root, "node_modules/.bin/vite"), "build"]);
    await selectFruit(root);

    await run(root, [
      "npm",
      "install",
      "--no-audit",
      "--no-fund",
      component(newTarballs, manifest.version, "runtime"),
      component(newTarballs, manifest.version, "dev"),
    ]);
    await writeFile(
      join(root, "src/main.js"),
      'import "default-ui/styles.css";\nimport "default-ui/components";\n',
    );
    // 0.2's plugin entry is gone: the config moves to the plugin subpath,
    // keeping the prefix so the element tag stays upgrade-check-select-basic.
    await writeFile(
      join(root, "vite.config.ts"),
      'import { defineConfig } from "vite";\nimport { spin } from "@spinjs/dev/plugin";\n\nexport default defineConfig({\n  plugins: [spin.vite({ prefix: "upgrade-check" })],\n});\n',
    );
    await run(root, [spin, "component", "copy", "select", "basic"]);
    // Migration completes by removing the 0.2 component: lib/components is
    // governed scan scope now, and its preset classes do not exist typed.
    await rm(join(root, "src/lib/components"), { recursive: true, force: true });
    const nextComponent = join(root, "spin/components/select/basic.spin");
    await writeFile(
      nextComponent,
      (await readFile(nextComponent, "utf8")).replace('label: "Fruit"', 'label: "Produce"'),
    );
    await run(root, [join(root, "node_modules/.bin/vite"), "build"]);
    await selectFruit(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);
