/**
 * The docs site, verified in Firefox: every route renders, nothing leaks,
 * nothing overflows, and the interactive surfaces work.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import { run as runSpin } from "../../../../packages/dev/src/cli/main.ts";
import { GETTING_STARTED_SNIPPETS } from "../pages/docs/getting-started/getting-started.snippets.ts";
import { firefox, type Browser, type Page } from "playwright-core";
import { PRIMITIVE_SHEETS } from "@spinjs/preset";
import { DOCS_GROUPS, TOP_SECTIONS } from "../shell/nav.ts";

const PORT = Number(process.env.DOCS_PORT ?? "5221");
const URL = `http://localhost:${PORT}`;
const PREVIEW = process.env.DOCS_PREVIEW === "1";
const FIREFOX =
  process.env.SPIN_FIREFOX ??
  `${process.env.HOME}/.cache/ms-playwright/firefox-1572/firefox/firefox`;

let server: ReturnType<typeof Bun.spawn> | undefined;
let browser: Browser | undefined;

function docRoutes(): readonly string[] {
  return DOCS_GROUPS.flatMap((group) => group.items.map((item) => item.href));
}

async function waitForServer(url: string, timeoutMs: number): Promise<void> {
  const start = Date.now();
  for (;;) {
    try {
      const response = await fetch(url);
      const text = await response.text();
      if (response.ok && text.includes('id="app"') && (PREVIEW || text.includes("/src/main.tsx"))) {
        return;
      }
    } catch {
      // Not up yet.
    }
    if (Date.now() - start > timeoutMs) {
      throw new Error(`docs server never came up at ${url}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

beforeAll(async () => {
  server = Bun.spawn(
    ["bun", "--bun", "vite", PREVIEW ? "preview" : "dev", "--port", String(PORT), "--strictPort"],
    {
      cwd: `${import.meta.dir}/../..`,
      stdout: "ignore",
      stderr: "ignore",
    },
  );
  await waitForServer(URL, 90000);
  browser = await firefox.launch({ executablePath: FIREFOX });
  if (!PREVIEW) {
    // Vite serves the shell before its dep optimizer finishes the jibe SDK:
    // the first navigation can fail the dynamic import while the transform
    // is still cold. Retry until the landing page renders its heading.
    const warm = await browser.newPage();
    try {
      const warmStart = Date.now();
      for (;;) {
        await warm.goto(URL, { waitUntil: "networkidle" });
        const h1 = await warm
          .locator("main h1, h1")
          .first()
          .textContent()
          .catch(() => null);
        if (h1 !== null && h1.trim().length > 0) {
          await warm.goto(`${URL}/docs/getting-started/overview`, {
            waitUntil: "networkidle",
          });
          await warm.waitForTimeout(800);
          break;
        }
        if (Date.now() - warmStart > 90000) {
          throw new Error("docs landing never rendered its heading");
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } finally {
      await warm.close();
    }
  }
}, 180000);

afterAll(async () => {
  await browser?.close();
  server?.kill();
});

async function newPage(): Promise<Page> {
  const page = await browser!.newPage({
    viewport: { width: 1440, height: 900 },
  });
  return page;
}

describe("docs routes", () => {
  test("the adoption guide explains how to migrate copied 0.2 components", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/getting-started/paths`, { waitUntil: "networkidle" });
      expect(
        await page.getByRole("heading", { name: "Upgrading from 0.2 alpha" }).innerText(),
      ).toContain("Upgrading from 0.2 alpha");
      const text = await page.locator("main").innerText();
      expect(text).toContain("src/lib/components");
      expect(text).toContain("spin/components");
      expect(text).toContain(".spin");
      expect(text).toContain("getTriggerProps()");
      expect(text).toContain("Trigger()");
    } finally {
      await page.close();
    }
  }, 60000);

  for (const href of docRoutes()) {
    test(`${href} renders its h1 with no errors and no leaked markdown`, async () => {
      const page = await newPage();
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const failedRequests: string[] = [];
      const onConsole = (message: { type(): string; text(): string }) => {
        if (message.type() !== "error") return;
        if (message.text().includes("downloadable font: download failed")) return;
        consoleErrors.push(message.text());
      };
      const onPageError = (error: unknown) => pageErrors.push(String(error));
      const onRequestFailed = (request: {
        url(): string;
        failure(): { errorText?: string } | null;
      }) => {
        if (request.failure()?.errorText === "NS_BINDING_ABORTED") {
          return;
        }
        failedRequests.push(request.url());
      };
      page.on("console", onConsole);
      page.on("pageerror", onPageError);
      page.on("requestfailed", onRequestFailed);
      try {
        await page.goto(`${URL}${href}`, { waitUntil: "networkidle" });
        const h1 = await page.locator("main h1, h1").first().textContent();
        expect(h1?.trim().length).toBeGreaterThan(0);
        const main = await page.locator("main").first().innerText();
        expect(main).not.toMatch(/\[[^\]]+\]\([^)]+\)/);
        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
        expect(failedRequests).toEqual([]);
      } finally {
        page.off("console", onConsole);
        page.off("pageerror", onPageError);
        page.off("requestfailed", onRequestFailed);
        await page.close();
      }
    }, 60000);
  }

  test("top sections all resolve", async () => {
    const page = await newPage();
    for (const section of TOP_SECTIONS) {
      if (section.href === "/playground") {
        const res = await fetch(`${URL}${section.href}`);
        expect(res.ok).toBe(true);
        continue;
      }
      const response = await page.goto(`${URL}${section.href}`, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.ok()).toBe(true);
    }
    await page.close();
  }, 60000);

  test("the legacy primitives route resolves to the primitives guide", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/primitives`, { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/docs/primitives/overview");
    expect(new globalThis.URL(page.url()).pathname).toBe("/docs/primitives/overview");
    await page.close();
  }, 30000);

  test("the old prose guide opens long-form content", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/primitives/prose`, { waitUntil: "domcontentloaded" });
      await page.waitForURL("**/docs/theme/long-form");
      expect(await page.locator("main h1").innerText()).toBe("Long-form content");
      const markdown = await fetch(`${URL}/docs/theme/long-form.md`);
      expect(markdown.headers.get("content-type")).toContain("text/markdown");
      expect(await markdown.text()).toContain("<prose>");
    } finally {
      await page.close();
    }
  }, 30000);

  test("custom primitives link to the HTML element catalog", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/primitives/custom-css`, { waitUntil: "networkidle" });
      await page.getByRole("link", { name: "the component catalog" }).click();
      await page.waitForURL("**/components?kind=primitives");
      expect(await page.locator("main").innerText()).toContain("Styled native HTML tags");
    } finally {
      await page.close();
    }
  }, 30000);

  test(".spin guides are linked and available as Markdown", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/components/overview`, { waitUntil: "networkidle" });
      await page.locator("main").getByRole("link", { name: ".spin syntax", exact: true }).click();
      await page.waitForURL("**/docs/components/spin-syntax");
      expect(await page.locator("main h1").innerText()).toBe(".spin syntax");

      const syntax = await fetch(`${URL}/docs/components/spin-syntax.md`);
      expect(syntax.headers.get("content-type")).toContain("text/markdown");
      expect(await syntax.text()).toContain("show={expr}");
      const tutorial = await fetch(`${URL}/docs/components/spin-tutorial.md`);
      expect(tutorial.headers.get("content-type")).toContain("text/markdown");
      expect(await tutorial.text()).toContain("spin/components/desk.spin");
    } finally {
      await page.close();
    }
  }, 30000);

  test("Markdown for Agents serves /llms.txt and .md endpoints", async () => {
    const llms = await fetch(`${URL}/llms.txt`);
    expect(llms.ok).toBe(true);
    expect(llms.headers.get("content-type")).toContain("text/markdown");
    const llmsText = await llms.text();
    expect(llmsText).toContain("# Spin Documentation");
    const primitiveCount = Object.keys(PRIMITIVE_SHEETS).length;
    expect(llmsText).toContain(`${primitiveCount} CSS primitives`);
    expect(llmsText).toContain("spin/primitives/*.css");
    expect(llmsText).toContain("npm run build");
    expect(llmsText).toContain("`Stack`/`Row`/`Box`/`Grid`");
    expect(llmsText).toContain("/docs/utilities/patterns");

    const md = await fetch(`${URL}/docs/theme/overview.md`);
    expect(md.ok).toBe(true);
    expect(md.headers.get("content-type")).toContain("text/markdown");
    expect(md.headers.get("content-signal")).toContain("ai-input=yes");
    const mdText = await md.text();
    expect(mdText).toContain('title: "Themes & Tokens · Spin Docs"');

    const negotiated = await fetch(`${URL}/docs/theme/overview`, {
      headers: { Accept: "text/markdown" },
    });
    expect(negotiated.ok).toBe(true);
    expect(negotiated.headers.get("content-type")).toContain("text/markdown");
    expect(negotiated.headers.get("vary")).toContain("Accept");
    expect(await negotiated.text()).toContain('title: "Themes & Tokens · Spin Docs"');
  }, 30000);
});

describe("tables", () => {
  const TABLE_PAGES = [
    "/docs/getting-started/overview",
    "/docs/getting-started/paths",
    "/docs/theme/reference",
    "/docs/tooling/cli",
    "/docs/tooling/lints",
    "/docs/tooling/mcp",
  ] as const;
  for (const href of TABLE_PAGES) {
    test(`${href} tables fit their column without horizontal scroll`, async () => {
      const page = await newPage();
      await page.goto(`${URL}${href}`, { waitUntil: "networkidle" });
      const overflows = await page.evaluate(() => {
        const bad: string[] = [];
        for (const table of document.querySelectorAll("main table")) {
          const parent = table.parentElement;
          if (parent === null) continue;
          if (table.scrollWidth > parent.clientWidth + 2) {
            bad.push(table.outerHTML.slice(0, 120));
          }
        }
        return bad;
      });
      expect(overflows).toEqual([]);
      await page.close();
    }, 60000);
  }
});

describe("bundler picker", () => {
  test("keyboard selects a bundler and exposes its setup", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/getting-started/install`, { waitUntil: "networkidle" });
      const tabs = page.getByRole("tablist", { name: "Bundler" });
      await tabs.getByRole("tab", { name: "Vite" }).focus();
      await page.keyboard.press("ArrowRight");
      const rspack = tabs.getByRole("tab", { name: "Rspack" });
      expect(await rspack.getAttribute("aria-selected")).toBe("true");
      expect(await rspack.evaluate((element) => element === document.activeElement)).toBe(true);
      expect(await page.locator("main pre").nth(1).innerText()).toContain("spin.rspack()");
      await page.keyboard.press("End");
      expect(await tabs.getByRole("tab", { name: "UnoCSS" }).getAttribute("aria-selected")).toBe(
        "true",
      );
      expect(await page.locator("main pre").nth(1).innerText()).toContain("spinPreset");
    } finally {
      await page.close();
    }
  }, 60000);

  test("quickstart presents executable install commands on separate lines", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/getting-started/quickstart`, { waitUntil: "networkidle" });
      const frame = page.getByRole("button", { name: "Copy Install packages" }).locator("../..");
      expect(await frame.locator("pre").innerText()).toBe(
        "npm install -D @spinjs/dev\nnpm install @spinjs/components",
      );
    } finally {
      await page.close();
    }
  }, 60000);

  test("the quickstart builds and updates React state when a fruit is selected", async () => {
    const root = await mkdtemp(join(tmpdir(), "spin-docs-quickstart-"));
    const repo = resolve(import.meta.dir, "../../../..");
    let preview: Bun.Server<unknown> | undefined;
    let page: Page | undefined;
    try {
      await mkdir(join(root, "src"));
      await mkdir(join(root, "node_modules"));
      for (const name of ["@spinjs", "vite"]) {
        await symlink(join(repo, "node_modules", name), join(root, "node_modules", name), "dir");
      }
      for (const name of ["react", "react-dom", "@types"]) {
        await symlink(join(repo, "apps/docs/node_modules", name), join(root, "node_modules", name), "dir");
      }
      await writeFile(join(root, "package.json"), JSON.stringify({ name: "quickstart-check", private: true, type: "module" }));
      await writeFile(join(root, "tsconfig.json"), JSON.stringify({
        compilerOptions: {
          target: "ES2022", module: "ESNext", moduleResolution: "bundler",
          jsx: "react-jsx", strict: true, skipLibCheck: true, noEmit: true,
          allowImportingTsExtensions: true,
        },
        include: ["src"],
      }));
      await writeFile(join(root, "vite.config.ts"), 'import { defineConfig } from "vite";\nexport default defineConfig({});\n');
      await writeFile(join(root, "index.html"), '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
      const messages: string[] = [];
      const command = async (sample: string, extra: string[] = []) => {
        const args = sample.replace(/^npx spin\s+/, "").split(/\s+/);
        const exit = await runSpin([...args, ...extra, "--root", root], (line) => messages.push(line), (line) => messages.push(line));
        expect(exit, messages.join("\n")).toBe(0);
      };
      await command(GETTING_STARTED_SNIPPETS.initAcme, ["--yes", "--bundler", "vite", "--linter", "none"]);
      await writeFile(join(root, "src/main.tsx"), GETTING_STARTED_SNIPPETS.reactEntry);
      await writeFile(join(root, "src/App.tsx"), GETTING_STARTED_SNIPPETS.reactScreen);
      await build({ root, logLevel: "silent" });
      preview = Bun.serve({
        hostname: "127.0.0.1",
        port: 0,
        async fetch(request) {
          const path = new globalThis.URL(request.url).pathname;
          const file = Bun.file(join(root, "dist", path === "/" ? "index.html" : path));
          return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
        },
      });
      page = await newPage();
      await page.goto(preview.url.href);
      expect(await page.getByLabel("Order name").inputValue()).toBe("Weekly fruit box");
      await command(GETTING_STARTED_SNIPPETS.selectCopy);
      const entry = GETTING_STARTED_SNIPPETS.reactEntry.replace(
        'import App from "./App.tsx";',
        `${GETTING_STARTED_SNIPPETS.componentsEntry}\nimport App from "./App.tsx";`,
      );
      await writeFile(join(root, "src/main.tsx"), entry);
      await writeFile(join(root, "src/App.tsx"), GETTING_STARTED_SNIPPETS.selectScreen);
      await build({ root, logLevel: "silent" });
      const typecheck = Bun.spawn([process.execPath, join(repo, "node_modules/typescript/bin/tsc"), "-p", root], { stdout: "pipe", stderr: "pipe" });
      const [exit, stdout, stderr] = await Promise.all([
        typecheck.exited, new Response(typecheck.stdout).text(), new Response(typecheck.stderr).text(),
      ]);
      expect(exit, stdout + stderr).toBe(0);
      await page.goto(preview.url.href);
      await page.getByText("Current pick: Apple.").waitFor();
      await page.getByRole("combobox", { name: "Fruit" }).click();
      await page.getByRole("option", { name: "Banana" }).click();
      await page.getByText("Current pick: Banana.").waitFor();
    } finally {
      await page?.close();
      await preview?.stop(true);
      await rm(root, { recursive: true, force: true });
    }
  }, 120000);

  const TABS = [
    "Vite",
    "Rspack",
    "webpack",
    "Rollup",
    "Rolldown",
    "esbuild",
    "Bun",
    "UnoCSS",
  ] as const;
  for (const href of ["/docs/getting-started/install"] as const) {
    test(`${href} switches between all 8 bundlers`, async () => {
      const page = await newPage();
      await page.goto(`${URL}${href}`, { waitUntil: "networkidle" });
      const tablist = page.getByRole("tablist", { name: "Bundler" });
      await tablist.scrollIntoViewIfNeeded();
      const seen = new Set<string>();
      for (const name of TABS) {
        await tablist.getByRole("tab", { name }).click();
        const code = await page.locator("main pre").nth(1).innerText();
        expect(code.length).toBeGreaterThan(0);
        if (name === "UnoCSS") {
          expect(code).toContain("spinPreset");
        }
        seen.add(name);
      }
      expect([...seen].sort()).toEqual([...TABS].sort());
      await page.close();
    }, 60000);
  }
});

describe("components world", () => {
  test("/components/button leads with live preview, toggles code view, and renders classes table", async () => {
    const page = await newPage();
    await page.goto(`${URL}/components/button`, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    const previewTab = page.getByRole("button", { name: "Preview" }).first();
    const codeTab = page.getByRole("button", { name: "Code" }).first();
    expect(await previewTab.getAttribute("aria-pressed")).toBe("true");
    await codeTab.click();
    expect(await codeTab.getAttribute("aria-pressed")).toBe("true");
    const body = await page.locator("main").first().innerText();
    expect(body).toContain("Classes & elements");
    await page.goto(`${URL}/components/badge`, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    const badgeBody = await page.locator("main").first().innerText();
    expect(badgeBody).toContain("Theme tokens");
    await page.close();
  }, 60000);

  test("/components/machine-select leads with live examples and shows props & events", async () => {
    const page = await newPage();
    await page.goto(`${URL}/components/machine-select`, {
      waitUntil: "networkidle",
    });
    const h1 = await page.locator("main h1").first().textContent();
    expect(h1?.trim()).toBe("select");
    const body = await page.locator("main").first().innerText();
    expect(body).toContain("Props & events");
    expect(body).toContain("Props");
    expect(body).toContain("Events");
    await page.close();
  }, 60000);
});

describe("guide demos", () => {
  test("inline previews fit without internal scrolling and use themed scrollbars", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/getting-started/overview`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector('iframe[title="Spin example"]');
    const deadline = Date.now() + 10_000;
    let frame = page.frames().find((candidate) => candidate.url().endsWith("/examples/shell.html"));
    while (frame === undefined && Date.now() < deadline) {
      await page.waitForTimeout(50);
      frame = page.frames().find((candidate) => candidate.url().endsWith("/examples/shell.html"));
    }
    expect(frame).toBeDefined();
    await frame!.waitForSelector("fieldset");
    const preview = await frame!.evaluate(() => {
      const root = document.querySelector<HTMLElement>("#root");
      if (root === null) throw new Error("preview root is missing");
      return {
        clientWidth: root.clientWidth,
        scrollWidth: root.scrollWidth,
        clientHeight: root.clientHeight,
        scrollHeight: root.scrollHeight,
        overflow: getComputedStyle(root).overflow,
      };
    });
    expect(preview.scrollWidth).toBeLessThanOrEqual(preview.clientWidth + 1);
    expect(preview.scrollHeight).toBeLessThanOrEqual(preview.clientHeight + 1);
    expect(preview.overflow).toBe("hidden");
    const scrollbar = await page.evaluate(() => {
      let scroller = document.querySelector<HTMLElement>("main");
      while (scroller !== null && getComputedStyle(scroller).overflowY !== "auto") {
        scroller = scroller.parentElement;
      }
      if (scroller === null) throw new Error("docs content scroller is missing");
      const probe = document.createElement("div");
      probe.style.scrollbarColor = "var(--color-border-strong) var(--color-surface-sunken)";
      document.body.append(probe);
      const expected = getComputedStyle(probe).scrollbarColor;
      probe.remove();
      return {
        actual: getComputedStyle(scroller).scrollbarColor,
        expected,
      };
    });
    expect(scrollbar.actual).toBe(scrollbar.expected);
    await page.close();
  }, 60000);

  test("code snippets wrap instead of scrolling horizontally", async () => {
    const page = await newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${URL}/docs/getting-started/architecture`, {
      waitUntil: "domcontentloaded",
    });
    const pre = page.locator("main pre").first();
    await pre.waitFor({ state: "visible" });
    const metrics = await pre.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      whiteSpace: getComputedStyle(element).whiteSpace,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.whiteSpace).toBe("pre-wrap");
    await page.close();
  }, 60000);

  test("/docs/components/controllers mounts docs-select with live state", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/components/controllers`, {
      waitUntil: "networkidle",
    });
    const demo = page.locator("#guide-components-demo");
    await demo.waitFor({ state: "attached" });
    await page.getByRole("button", { name: "setOpen(true)" }).click();
    const body = await page.locator("main").first().innerText();
    expect(body).toContain("state.value");
    await page.close();
  }, 60000);

  test("/docs/components/machines runs the signal demo", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/components/machines`, {
      waitUntil: "networkidle",
    });
    await page.getByRole("button", { name: "count(count() + 1)" }).click();
    const body = await page.locator("main").first().innerText();
    expect(body).toContain("count: 1, doubled: 2");
    await page.close();
  }, 60000);
});

describe("search and studio", () => {
  test("Control+k opens search and Enter navigates", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/getting-started/overview`, {
      waitUntil: "networkidle",
    });
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ state: "visible" });
    await page.getByRole("combobox").fill("quickstart");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/docs/getting-started/quickstart", {
      timeout: 10000,
    });
    const h1 = await page.locator("main h1").first().textContent();
    expect(h1?.trim()).toBe("Quickstart");
    await page.close();
  }, 60000);

  test("svelte search surfaces and navigates to the controllers guide", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/getting-started/overview`, {
      waitUntil: "networkidle",
    });
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ state: "visible" });
    await page.getByRole("combobox").fill("svelte");
    const option = page.getByRole("option", { name: /Controllers/ });
    await option.first().waitFor({ state: "visible", timeout: 10000 });
    await option.first().click();
    await page.waitForURL("**/docs/components/controllers", {
      timeout: 10000,
    });
    const h1 = await page.locator("main h1").first().textContent();
    expect(h1?.trim()).toBe("Controllers");
    await page.close();
  }, 60000);

  test("/tokens navigates to the token reference", async () => {
    const page = await newPage();
    await page.goto(`${URL}/tokens`, {
      waitUntil: "networkidle",
    });
    await page.waitForURL("**/docs/theme/reference", {
      timeout: 10000,
    });
    const h1 = await page.locator("main h1").first().textContent();
    expect(h1?.trim()).toBe("Token Reference");
    await page.close();
  }, 60000);

  test("/studio embeds the interactive Studio sandbox with the single bar", async () => {
    const page = await newPage();
    await page.goto(`${URL}/studio`, {
      waitUntil: "domcontentloaded",
    });
    const frame = page.frameLocator("main iframe");
    const bar = frame.locator("#app header").first();
    await bar.waitFor({ state: "visible", timeout: 30000 });
    const nav = frame.locator('[data-testid="studio-nav"]').first();
    await nav.waitFor({ state: "visible", timeout: 30000 });
    const barBox = await bar.boundingBox();
    const navBox = await nav.boundingBox();
    expect(barBox).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(navBox!.y).toBeGreaterThanOrEqual(barBox!.y);
    expect(navBox!.y + navBox!.height).toBeLessThanOrEqual(barBox!.y + barBox!.height + 1);
    await page.close();
  }, 90000);
});
