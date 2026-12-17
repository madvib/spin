import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { withPage } from "./harness.ts";
import { designLanguages } from "../../../packages/theme/src/index.ts";
import { applySetup, clearIntegrationCache, planSetup } from "../../../packages/server/src/project/index.ts";
import { startDaemon } from "../../../packages/server/src/daemon.ts";
import { createSpinApp } from "../../../packages/dev/src/api/index.ts";

const repo = resolve(import.meta.dir, "../../..");
const studioDir = resolve(import.meta.dir, "../dist");

test("type faces display resolved families for aliased face rows", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-studio-type-faces-"));
  let daemon: Awaited<ReturnType<typeof startDaemon>> | undefined;
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "studio-type-faces", private: true, type: "module" }),
    );
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html lang="en"><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    );
    await writeFile(join(root, "src/main.ts"), "console.log('type faces');\n");
    const plan = await planSetup({
      root,
      choices: {
        mode: "app",
        system: "orbit",
        brand: "daylight",
        preset: "material",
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
    assert.notEqual(applied.status, "stale");
    await writeFile(
      join(root, "spin/daylight/tokens.json"),
      JSON.stringify(designLanguages.material, null, 2),
    );
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");

    daemon = await startDaemon({
      root,
      app: createSpinApp({ root, base: "/rpc", studioDir }),
      port: 0,
    });
    const url = new URL("/studio/tokens/type/faces", daemon.url).toString();
    await withPage(async (studio) => {
      const page = studio.page;
      await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      await page
        .locator('studio-font-combobox input[data-testid="font-combobox-input"]')
        .first()
        .waitFor({ state: "visible", timeout: 15_000 });
      await page.waitForTimeout(500);
      const values = await page.evaluate(() => {
        const out: Record<string, string> = {};
        for (const row of document.querySelectorAll("li")) {
          const path = row.querySelector("code")?.textContent?.trim() ?? "";
          if (!path.startsWith("font.family.")) continue;
          const input = row.querySelector(
            'studio-font-combobox input[data-testid="font-combobox-input"]',
          );
          if (input instanceof HTMLInputElement) out[path] = input.value;
        }
        return out;
      });
      assert.deepEqual(values, {
        "font.family.sans": "Roboto",
        "font.family.heading": "Outfit",
        "font.family.body": "Roboto",
        "font.family.serif": "ui-serif",
        "font.family.mono": "ui-monospace",
        "font.family.brand": "Bricolage Grotesque",
      });
    });
  } finally {
    daemon?.close();
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
