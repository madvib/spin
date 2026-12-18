import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { designLanguages } from "@spinjs/theme";
import { build } from "vite";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");
const MINIMAL_DURATIONS = { fast: 200, loop: 1600 } as const;

function durationMs(value: string): number {
  const amount = Number.parseFloat(value);
  return value.endsWith("ms") ? amount : amount * 1000;
}

test("reduced motion collapses transitions and stops looping animations on the floor", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-motion-floor-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "motion-floor-check", type: "module" }),
    );
    await mkdir(join(root, "src"));
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><div id="app"></div><script type="module" src="/src/main.ts"></script>',
    );
    await writeFile(
      join(root, "src/main.ts"),
      [
        'import "minimal-ui/styles.css";',
        'import { animate, ui } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "minimal-ui/tokens";',
        `const transition = ui({ transitionProperty: "opacity", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard });`,
        `const animation = ui({ animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear) });`,
        'document.querySelector("#app")!.innerHTML = `<div id="transition" class="${transition}"></div><div id="animation" class="${animation}"></div>`;',
      ].join("\n"),
    );
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { minimal: { $extends: "minimal" } } };\n`,
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite({ studio: false })],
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
    const origin = `http://127.0.0.1:${server.port}`;

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(origin);
    await page.locator("#transition").waitFor({ state: "attached" });
    const reduced = await page.evaluate(() => {
      const transition = getComputedStyle(document.querySelector("#transition")!);
      const animation = getComputedStyle(document.querySelector("#animation")!);
      return {
        transitionDuration: transition.transitionDuration,
        animationDuration: animation.animationDuration,
        animationIterationCount: animation.animationIterationCount,
      };
    });
    assert.ok(durationMs(reduced.transitionDuration) < 0.1, reduced.transitionDuration);
    assert.ok(durationMs(reduced.animationDuration) < 0.1, reduced.animationDuration);
    assert.equal(reduced.animationIterationCount, "1");

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.reload();
    await page.locator("#transition").waitFor({ state: "attached" });
    const normal = await page.evaluate(() => {
      const transition = getComputedStyle(document.querySelector("#transition")!);
      const animation = getComputedStyle(document.querySelector("#animation")!);
      return {
        transitionDuration: transition.transitionDuration,
        animationDuration: animation.animationDuration,
        animationIterationCount: animation.animationIterationCount,
      };
    });
    assert.equal(durationMs(normal.transitionDuration), MINIMAL_DURATIONS.fast);
    assert.equal(durationMs(normal.animationDuration), MINIMAL_DURATIONS.loop);
    assert.equal(normal.animationIterationCount, "infinite");
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
