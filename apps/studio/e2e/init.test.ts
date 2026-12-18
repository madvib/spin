/** Studio-first setup in a real browser against the built Studio bundle. */

import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import type { Page } from "playwright-core";
import { withPage } from "./harness.ts";
import { startDaemon } from "../../../packages/server/src/daemon.ts";
import { endSetupSession, loadSpinIntegration, onSetupCancel, startSetupSession } from "../../../packages/server/src/project/index.ts";
import { createSpinApp } from "../../../packages/dev/src/api/index.ts";

const studioDir = resolve(import.meta.dir, "../dist");

async function fixture(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "spin-studio-init-"));
  await mkdir(join(dir, "packages/app/src"), { recursive: true });
  await writeFile(
    join(dir, "package.json"),
    JSON.stringify({ name: "studio-workspace", private: true, workspaces: ["packages/*"] }, null, 2),
  );
  await writeFile(
    join(dir, "packages/app/package.json"),
    JSON.stringify(
      {
        name: "studio-app",
        private: true,
        type: "module",
        scripts: { build: "vite build" },
        dependencies: { vite: "^8.0.0" },
      },
      null,
      2,
    ),
  );
  await writeFile(
    join(dir, "packages/app/index.html"),
    '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>',
  );
  await writeFile(join(dir, "packages/app/src/main.ts"), "console.log('app');\n");
  return dir;
}

async function there(path: string): Promise<boolean> {
  return await stat(path).then(() => true).catch(() => false);
}

/** Text of the page, including the workbench's open shadow roots. */
async function renderedText(page: Page): Promise<string> {
  return await page.evaluate(() => {
    const collect = (root: ParentNode): string => {
      let text = "";
      for (const child of root.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          text += child.textContent ?? "";
        } else if (child instanceof Element) {
          text += collect(child.shadowRoot ?? child);
          text += "\n";
        }
      }
      return text;
    };
    return collect(document);
  });
}

test("setup inspects before writing, previews the real design, and applies a reviewed plan", async () => {
  const root = await fixture();
  const session = await startSetupSession(root);
  const daemon = await startDaemon({
    root,
    app: createSpinApp({ root, base: "/rpc", studioDir }),
    port: 0,
  });
  const url = new URL(`/studio/?library&cap=${encodeURIComponent(session.capability)}`, daemon.url).toString();
  try {
    await withPage(async (page) => {
      const p = page.page;
      const errors: string[] = [];
      p.on("pageerror", (error) => errors.push(String(error)));
      p.on("console", (message) => {
        if (message.type() === "error") errors.push(`${message.text()} @ ${message.location().url}`);
      });
      await p.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      await p.waitForTimeout(600);
      assert.equal(await p.locator("h1").first().textContent(), "Set up your design system");
      assert.equal(await there(join(root, "packages/app/spin.ts")), false);
      assert.equal(await there(join(root, "spin.ts")), false);

      // Location starts where the command ran; workspace members are offered.
      await p.getByRole("button", { name: "packages/app" }).click();
      await p.waitForTimeout(700);
      assert.equal(await p.getByLabel("Location").inputValue(), "packages/app");
      assert.equal(await p.getByRole("button", { name: "Continue" }).isDisabled(), false);
      await p.getByRole("button", { name: "Continue" }).click();

      await p.getByLabel("Design system name").fill("orbit");
      await p.getByLabel("Brand name").fill("daylight");
      await p.waitForTimeout(500);
      await p.getByRole("button", { name: /No preset/ }).click();
      await p.waitForTimeout(900);
      const primaryShown = async (): Promise<string> => {
        const caption = p.getByText(/^Primary (#|—)/);
        await caption.waitFor({ state: "visible", timeout: 15_000 });
        return (await caption.innerText()).replace("Primary ", "").trim();
      };
      const waitPrimary = async (expected: string): Promise<string> => {
        const deadline = Date.now() + 15_000;
        for (;;) {
          const shown = await primaryShown();
          if (shown === expected || Date.now() > deadline) return shown;
          await p.waitForTimeout(250);
        }
      };
      const base = await primaryShown();
      assert.match(base, /^#[0-9a-f]{6}$/);
      await p.getByLabel("Primary color").fill("#1d4ed8");
      assert.equal(await waitPrimary("#1d4ed8"), "#1d4ed8");
      await p.getByRole("button", { name: "Dark", exact: true }).click();
      const dark = await primaryShown();
      assert.match(dark, /^#[0-9a-f]{6}$/);
      assert.notEqual(dark, "#1d4ed8");
      await p.getByRole("button", { name: "Reset color" }).click();
      assert.equal(await waitPrimary(base), base);
      await p.getByRole("button", { name: "Light", exact: true }).click();
      await p.getByLabel("Primary color").fill("#1d4ed8");
      assert.equal(await waitPrimary("#1d4ed8"), "#1d4ed8");
      await p.getByRole("button", { name: "Dark", exact: true }).click();
      assert.equal(await primaryShown(), dark);
      await p.getByRole("button", { name: "Light", exact: true }).click();

      await p.getByLabel("Icon collection").fill("lucide");
      await p.getByLabel("Icon stroke").selectOption("outline");
      await p.getByRole("button", { name: "None", exact: true }).click();
      await p.getByLabel("Primitive button").check();
      await p.getByLabel("Primitive panel").check();
      await p.getByLabel("Component dialog").check();
      await p.waitForTimeout(300);
      await p.screenshot({ path: join(root, "design-desktop.png"), fullPage: true });
      await p.setViewportSize({ width: 420, height: 900 });
      await p.waitForTimeout(250);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
        true,
      );
      await p.screenshot({ path: join(root, "design-narrow.png"), fullPage: true });
      await p.setViewportSize({ width: 1280, height: 900 });
      await p.getByRole("button", { name: "Continue" }).click();

      await p.waitForTimeout(400);
      await p.getByRole("button", { name: "oxlint", exact: true }).click();
      await p.getByLabel("Brand skill").check();
      await p.getByRole("button", { name: "Manual installation" }).click();
      await p.getByRole("button", { name: "Review changes" }).click();
      await p.waitForTimeout(1500);
      assert.equal(await p.locator("h2").last().textContent(), "Review changes");
      const reviewText = await renderedText(p);
      assert(reviewText.includes("spin/daylight/tokens.json"));
      assert(reviewText.includes("vite.config.ts"));
      assert(reviewText.includes("src/main.ts"));
      assert(reviewText.includes(".mcp.json"));
      assert(reviewText.includes("npm install --ignore-scripts"));
      assert(reviewText.includes("Action required"));
      await p.screenshot({ path: join(root, "review-desktop.png"), fullPage: true });
      await p.setViewportSize({ width: 420, height: 900 });
      await p.waitForTimeout(250);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1),
        true,
      );
      await p.screenshot({ path: join(root, "review-narrow.png"), fullPage: true });
      await p.setViewportSize({ width: 1280, height: 900 });
      await p.getByRole("button", { name: "Apply changes" }).click();
      await p.waitForTimeout(1200);
      assert.equal(await p.locator("h2").first().textContent(), "Action required");
      assert.equal(await p.getByRole("button", { name: "Open Studio" }).isEnabled(), true);
      await p.screenshot({ path: join(root, "result-desktop.png"), fullPage: true });
      assert.equal(errors.length, 0, errors.join(" | "));

      const appRoot = join(root, "packages/app");
      const tokens = JSON.parse(await readFile(join(appRoot, "spin/daylight/tokens.json"), "utf8")) as {
        $extends?: string;
        color?: { primary?: { $value?: string } };
      };
      assert.equal(tokens.$extends, "base");
      assert.equal(tokens.color?.primary?.$value, "#1d4ed8");
      const brand = JSON.parse(await readFile(join(appRoot, "spin/daylight/brand.json"), "utf8")) as {
        icons?: { collection?: string; stroke?: string };
      };
      assert.deepEqual(brand.icons, { collection: "lucide", stroke: "outline" });
      assert.equal(await there(join(appRoot, "spin/components/dialog/basic.spin")), true);
      assert((await readFile(join(appRoot, "src/main.ts"), "utf8")).includes('import "orbit/styles.css";'));
      assert((await readFile(join(appRoot, "vite.config.ts"), "utf8")).includes("spin.vite()"));
      const mcp = JSON.parse(await readFile(join(appRoot, ".mcp.json"), "utf8")) as {
        mcpServers: { spin: { command: string; args: string[] } };
      };
      assert.equal(mcp.mcpServers.spin.command, join(root, "node_modules/.bin/spin"));
      assert.deepEqual(mcp.mcpServers.spin.args, ["mcp"]);
      const oxlint = JSON.parse(await readFile(join(appRoot, ".oxlintrc.json"), "utf8")) as {
        rules?: Record<string, string>;
      };
      assert.equal(oxlint.rules?.["spin/closed-vocabulary"], "error");
      assert.equal(await there(join(appRoot, ".agents/skills/daylight-brand/SKILL.md")), true);
      assert.equal(await there(join(appRoot, ".agents/skills/spin/SKILL.md")), true);
      const audit = await readdir(join(appRoot, "spin"), { recursive: true });
      assert(audit.includes("manifest.gen.ts"));

      await p.getByRole("button", { name: "Open Studio" }).click();
      await p.waitForURL((wanted) => wanted.pathname === "/studio/", { timeout: 15_000 });
      await p.getByRole("button", { name: "Design system" }).click();
      await p.getByRole("button", { name: "Colors" }).waitFor({ state: "visible" });
      const catalog = await p.request.get(
        new URL("/workbench/catalog.json?theme=daylight&mode=light", daemon.url).toString(),
      );
      assert.equal(catalog.ok(), true);
      assert((await catalog.text()).includes("daylight"));
    });
  } finally {
    daemon.close();
    endSetupSession();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

test("cancel leaves the fixture untouched and notifies the launcher", async () => {
  const root = await fixture();
  const session = await startSetupSession(root);
  const daemon = await startDaemon({
    root,
    app: createSpinApp({ root, base: "/rpc", studioDir }),
    port: 0,
  });
  const url = new URL(`/studio/?library&cap=${encodeURIComponent(session.capability)}`, daemon.url).toString();
  let notified = false;
  onSetupCancel(() => {
    notified = true;
  });
  try {
    await withPage(async (page) => {
      const p = page.page;
      await p.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      await p.waitForTimeout(500);
      await p.getByRole("button", { name: "Cancel" }).first().click();
      await p
        .getByRole("heading", { name: "Set up your design system" })
        .waitFor({ state: "detached", timeout: 10_000 });
      await p.waitForTimeout(300);
      assert.equal(notified, true);
      assert.deepEqual((await readdir(root)).sort(), ["package.json", "packages"]);
      assert.equal(await there(join(root, "spin.ts")), false);
      assert.equal(await there(join(root, "packages/app/spin.ts")), false);
      assert.deepEqual(await readdir(join(root, "packages/app/src")), ["main.ts"]);
    });
  } finally {
    onSetupCancel(undefined);
    daemon.close();
    endSetupSession();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

async function packageFixture(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "spin-studio-package-"));
  await mkdir(join(dir, "packages/ui"), { recursive: true });
  await writeFile(
    join(dir, "package.json"),
    JSON.stringify({ name: "studio-workspace", private: true, workspaces: ["packages/*"] }, null, 2),
  );
  await writeFile(
    join(dir, "packages/ui/package.json"),
    JSON.stringify(
      {
        name: "@acme/orbit",
        version: "0.1.0",
        private: true,
        type: "module",
      },
      null,
      2,
    ),
  );
  await (await import("node:fs/promises")).symlink(
    resolve(import.meta.dir, "../../../node_modules"),
    join(dir, "packages/ui/node_modules"),
    "dir",
  );
  return dir;
}

test("package-only setup opens in Studio and saves an edit without app config", async () => {
  const root = await packageFixture();
  const session = await startSetupSession(root);
  const daemon = await startDaemon({
    root,
    app: createSpinApp({ root, base: "/rpc", studioDir }),
    port: 0,
  });
  const url = new URL(`/studio/?library&cap=${encodeURIComponent(session.capability)}`, daemon.url).toString();
  try {
    await withPage(async (studioPage) => {
      const p = studioPage.page;
      const errors: string[] = [];
      p.on("pageerror", (error) => errors.push(String(error)));
      p.on("console", (message) => {
        if (message.type() === "error") errors.push(`${message.text()} @ ${message.location().url}`);
      });
      await p.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      await p.waitForTimeout(600);
      await p.getByRole("button", { name: "packages/ui" }).click();
      await p.waitForTimeout(700);
      await p.getByText("Create a design system package").click();
      await p.getByRole("button", { name: "Continue" }).click();
      await p.getByLabel("Design system name").fill("@acme/orbit");
      await p.getByLabel("Brand name").fill("amber");
      await p.getByRole("button", { name: /No preset/ }).click();
      await p.waitForTimeout(900);
      await p.getByLabel("Primary color").fill("#0f766e");
      await p.waitForTimeout(900);
      await p.getByRole("button", { name: "Continue" }).click();
      await p.waitForTimeout(500);
      await p.getByRole("button", { name: "Manual installation" }).click();
      await p.getByRole("button", { name: "Review changes" }).click();
      await p.waitForTimeout(1200);
      const reviewText = await renderedText(p);
      assert(reviewText.includes("spin/index.ts"));
      assert(reviewText.includes("index.js"));
      assert(reviewText.includes("spin/manifest.gen.js"));
      await p.getByRole("button", { name: "Apply changes" }).click();
      await p.waitForTimeout(1200);
      assert.equal(await p.getByRole("button", { name: "Open Studio" }).isEnabled(), true);
      assert.equal(errors.length, 0, errors.join(" | "));
      p.on("requestfailed", (request) => {
        errors.push(`REQFAIL ${request.url()} ${request.failure()?.errorText ?? ""}`);
      });
      await p.getByRole("button", { name: "Open Studio" }).click();
      await p.waitForURL((wanted) => wanted.pathname === "/studio/", { timeout: 15_000 });
      try {
        await p.getByRole("button", { name: "Design system" }).waitFor({ state: "visible", timeout: 20_000 });
      } catch (error) {
        console.log("LANDING ERRORS:", errors.join(" | "));
        console.log("LANDING BODY:", ((await p.locator("body").textContent()) ?? "").slice(0, 600));
        const probe = await p.evaluate(async () => {
          const timed = async (url: string) => {
            const start = Date.now();
            try {
              const res = await fetch(url);
              return `${url} -> ${res.status} ${Date.now() - start}ms`;
            } catch (e) {
              return `${url} -> ERR ${String(e)} ${Date.now() - start}ms`;
            }
          };
          const resources = performance.getEntriesByType("resource").map((r) => r.name).slice(-12);
          const script = document.querySelector('script[src*="workbench"]')?.getAttribute("src");
          const assets = await Promise.all([
            timed("/workbench/workbench.js"),
            timed("/workbench/components.json"),
            timed("/workbench/catalog.json"),
          ]);
          return { script, resources, assets, html: document.documentElement.innerHTML.slice(0, 400) };
        });
        console.log("LANDING PROBE:", JSON.stringify(probe));
        throw error;
      }
      await p.getByRole("button", { name: "Design system" }).click();
      await p.getByRole("button", { name: "Colors" }).waitFor({ state: "visible" });
      const catalog = await p.request.get(
        new URL("/workbench/catalog.json?theme=amber&mode=light", daemon.url).toString(),
      );
      assert.equal(catalog.ok(), true);
      assert((await catalog.text()).includes("amber"));

      const target = join(root, "packages/ui");
      const loaded = await loadSpinIntegration(target);
      assert.equal(loaded.file, join(target, "spin/index.ts"));
      assert.equal(loaded.integration.brand, "amber");
      assert.equal(loaded.integration.prefix, "orbit");
      assert.equal(loaded.integration.specifierPrefix, "@acme/orbit");
    });
  } finally {
    daemon.close();
    endSetupSession();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
