/**
 * The docs site, verified in Firefox: every route renders, nothing leaks,
 * nothing overflows, and the interactive surfaces work.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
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

  test("Markdown for Agents serves /llms.txt and .md endpoints", async () => {
    const llms = await fetch(`${URL}/llms.txt`);
    expect(llms.ok).toBe(true);
    expect(llms.headers.get("content-type")).toContain("text/markdown");
    const llmsText = await llms.text();
    expect(llmsText).toContain("# Spin Documentation");
    const primitiveCount = Object.keys(PRIMITIVE_SHEETS).length;
    expect(primitiveCount).toBeGreaterThan(0);
    expect(llmsText).toContain(`${primitiveCount} CSS primitives`);
    expect(llmsText).toContain("spin/shortcuts.json");
    expect(llmsText).toContain("/docs/utilities/shortcuts");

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
