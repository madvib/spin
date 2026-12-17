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
import { firefox, type Browser, type Page } from "playwright-core";
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";
import { ALL_DOCS_PAGES, TOP_SECTIONS } from "../shell/nav.ts";

const PORT = Number(process.env.DOCS_PORT ?? "5221");
const URL = `http://localhost:${PORT}`;
const PREVIEW = process.env.DOCS_PREVIEW === "1";
// No hardcoded build path: playwright-core resolves the build matching
// its own version from its registry. A stale pinned binary (1572 against
// playwright 1.66) dies in Juggler before the first assertion.
const FIREFOX = process.env.SPIN_FIREFOX;

let server: ReturnType<typeof Bun.spawn> | undefined;
let browser: Browser | undefined;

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
  browser = await firefox.launch(FIREFOX === undefined ? {} : { executablePath: FIREFOX });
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
  test("Material theme header controls align on desktop and mobile", async () => {
    const page = await newPage();
    try {
      await page.goto(URL, { waitUntil: "domcontentloaded" });
      const header = page.getByRole("banner");
      await header.getByRole("button", { name: "Appearance settings" }).click();
      await page.getByRole("option", { name: "Material", exact: true }).click();
      await page.waitForFunction(() => document.documentElement.dataset.theme === "material");
      await page.keyboard.press("Escape");
      const desktop = [
        header.getByRole("button", { name: "Search documentation" }),
        header.getByRole("button", { name: "Appearance settings" }),
        header.locator("mode-picker-basic button"),
        header.getByRole("button", { name: "Spin on GitHub" }),
      ];
      const boxes = await Promise.all(desktop.map((control) => control.boundingBox()));
      expect(new Set(boxes.map((box) => box!.height)).size).toBe(1);
      expect(new Set(boxes.map((box) => box!.y)).size).toBe(1);
      expect(boxes[2]!.width).toBe(boxes[2]!.height);
      expect(boxes[3]!.width).toBe(boxes[3]!.height);

      await page.setViewportSize({ width: 320, height: 800 });
      await header.getByRole("button", { name: "Toggle navigation menu" }).click();
      const drawer = page.getByRole("navigation", { name: "Mobile navigation" });
      await drawer.getByRole("button", { name: "Appearance settings" }).click();
      await page.getByRole("option", { name: "Editorial", exact: true }).click();
      await page.waitForFunction(() => document.documentElement.dataset.theme === "editorial");
      expect(await drawer.getByRole("button", { name: "Appearance settings" }).innerText()).toContain("Editorial");
    } finally {
      await page.close();
    }
  }, 30000);

  for (const { href } of ALL_DOCS_PAGES) {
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

  test("code tips follow the colors and spacing on the page, including keyboard focus", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/primitives/custom-css`);
      const header = page.getByRole("banner");
      const appearance = header.getByRole("button", { name: "Appearance settings" });
      const choose = async (option: string) => {
        await appearance.click();
        await page.getByRole("option", { name: option, exact: true }).click();
        await page.keyboard.press("Escape");
      };
      const tip = async (accessor: string, keyboard = false) => {
        const token = page.locator("main pre span").filter({ hasText: accessor }).first();
        await token.scrollIntoViewIfNeeded();
        if (keyboard) await token.focus();
        else await token.hover();
        const text = await page.getByRole("tooltip").innerText({ timeout: 5000 });
        return text.replace(/\s+/g, " ").trim();
      };
      const checkColor = async (path: string, keyboard = false) => {
        const info = await tip(`tokens.color.${path.replaceAll("-", "_")}`, keyboard);
        const [label, value] = info.split(" = ");
        expect(label).toBe(`color.${path}`);
        const colors = await page.evaluate(({ name, displayed }) => {
          const css = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`);
          return [css, displayed].map((color) => {
            const ctx = document.createElement("canvas").getContext("2d")!;
            ctx.fillStyle = color.trim();
            return ctx.fillStyle;
          });
        }, { name: path, displayed: value! });
        expect(colors[1]).toBe(colors[0]);
        return colors[0];
      };
      await choose("Material");
      const material = await checkColor("primary");
      await choose("Eucalyptus");
      await page.waitForFunction(() => document.documentElement.dataset.palette === "eucalyptus");
      const eucalyptus = await checkColor("primary");
      expect(new Set([material, eucalyptus]).size).toBe(2);
      await checkColor("on-primary", true);
      const mode = header.locator("mode-picker-basic button");
      if (await mode.getAttribute("aria-label") === "Switch to light mode") await mode.click();
      await mode.click();
      await page.waitForFunction(() => document.documentElement.dataset.mode === "dark");
      await checkColor("primary", true);

      await page.goto(`${URL}/docs/utilities/patterns`);
      const panel = page.getByRole("group", { name: "Pattern layout preview" });
      for (const density of ["Compact", "Spacious"]) {
        await choose(density);
        const gap = await panel.evaluate((node) =>
          parseFloat(getComputedStyle(node).gap) / parseFloat(getComputedStyle(document.documentElement).fontSize));
        expect(await tip("tokens.spacing[4]")).toBe(`spacing.4 = ${gap}rem`);
      }
    } finally {
      await page.close();
    }
  }, 45000);

  test("the reading path continues from the design system to agent tools", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/getting-started/overview`, { waitUntil: "networkidle" });
      const rail = page.getByRole("navigation", { name: "Documentation" });
      await rail.getByRole("link", { name: "Your design system" }).click();
      await page.getByRole("navigation", { name: "Pagination" })
        .getByRole("link", { name: /Working with agents/ }).click();
      await page.waitForURL("**/docs/tooling/mcp");
      expect(await page.locator("main h1").innerText()).toBe("Working with agents");

      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "Toggle navigation menu" }).click();
      const drawer = page.getByRole("navigation", { name: "Mobile navigation" });
      await drawer.getByRole("link", { name: "Bundler Setup" }).click();
      await page.waitForURL("**/docs/getting-started/install");
      expect(await page.locator("main h1").innerText()).toBe("Bundler Setup");
    } finally {
      await page.close();
    }
  }, 30000);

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

  test("the primitives example resets a changed showtime and shares its form with Markdown readers", async () => {
    const page = await newPage();
    try {
      const url = `${URL}/docs/primitives/overview`;
      await page.goto(url, { waitUntil: "networkidle" });
      const main = page.getByRole("main");
      const showtime = main.getByRole("combobox", { name: "Showtime" });
      await showtime.selectOption({ label: "8:00 pm" });
      expect(await showtime.inputValue()).toBe("8:00 pm");
      await main.getByRole("button", { name: "Reset" }).click();
      expect(await showtime.inputValue()).toBe("6:00 pm");
      const code = await main.getByRole("group", { name: "Showtime.tsx" }).locator("pre").innerText();
      expect(code).toContain('type="reset"');
      expect(await (await fetch(`${url}.md`)).text()).toContain(code);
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
      const button = page.getByRole("main").getByRole("link", { name: /Button <button>/ });
      await button.click();
      await page.waitForURL("**/components/button");
      expect(await page.title()).toContain("Button");
      await page.getByRole("main").getByRole("button", { name: "Code", exact: true }).first().click();
      expect(await page.locator("main pre").first().innerText()).toContain('from "@<your-design-system>/primitives"');
    } finally {
      await page.close();
    }
  }, 30000);

  test("code cards identify the destination separately from the source to copy", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/getting-started/design-systems`);
      const configs = page.getByRole("group", { name: "spin.ts", exact: true });
      expect(await configs.first().locator("pre").innerText()).toContain('from "./spin/index.ts"');
      expect(await configs.last().locator("pre").innerText()).toContain('from "@<your-design-system>"');

      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${URL}/docs/components/spin-tutorial`);
      const boxOffice = page.getByRole("group", { name: "spin/components/box-office.spin" });
      expect(await boxOffice.getByText("spin/components/box-office.spin", { exact: true }).innerText())
        .toBe("spin/components/box-office.spin");
      expect(await boxOffice.locator("pre").innerText()).toStartWith('<script lang="ts">');
      const copy = boxOffice.getByRole("button", { name: "Copy spin/components/box-office.spin" });
      await copy.click();
      await copy.getByText("Copied", { exact: true }).waitFor();
      expect(await boxOffice.evaluate((node) => node.getBoundingClientRect().right <= innerWidth)).toBe(true);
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
      expect(await tutorial.text()).toContain("spin/components/box-office.spin");
    } finally {
      await page.close();
    }
  }, 30000);

  test("CLI Reference renders commands and matches its Markdown", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/tooling/cli`, { waitUntil: "networkidle" });
      const text = await page.getByRole("main").innerText();
      expect(text).toContain("spin init options");
      expect(text).toContain("--specifier-prefix");
      expect(text).toContain("strictClasses");
      expect(text).toContain("@spinjs/dev/plugin");
      expect(text).toContain("@spinjs/dev/mcp/main");

      const markdown = await fetch(`${URL}/docs/tooling/cli.md`);
      expect(markdown.ok).toBe(true);
      const body = await markdown.text();
      expect(body).toContain("## Commands and flags");
      expect(body).toContain("### spin init options");
      expect(body).toContain("--specifier-prefix");
      expect(body).toContain("@spinjs/dev/plugin");
      expect(body).toContain("@spinjs/dev/mcp/main");
    } finally {
      await page.close();
    }
  }, 60000);

  test("Markdown for Agents serves /llms.txt and .md endpoints", async () => {
    const llms = await fetch(`${URL}/llms.txt`);
    expect(llms.ok).toBe(true);
    expect(llms.headers.get("content-type")).toContain("text/markdown");
    const llmsText = await llms.text();
    expect(llmsText).toContain("# Spin Documentation");
    const primitiveCount = Object.keys(PRIMITIVE_SOURCES).length;
    expect(llmsText).toContain(`${primitiveCount} typed primitives`);
    expect(llmsText).toContain("spin/primitives/*.primitive.ts");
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
      const panel = page.getByRole("tabpanel");
      expect(await panel.innerText()).toContain("spin.rspack()");
      await page.keyboard.press("End");
      expect(await tabs.getByRole("tab", { name: "Bun" }).getAttribute("aria-selected")).toBe(
        "true",
      );
      expect(await panel.innerText()).toContain("Bun.build(");
      expect(await panel.innerText()).toContain("spin.bun()");
    } finally {
      await page.close();
    }
  }, 60000);

  test("quickstart gives readers and agents the same Studio launcher and setup guides", async () => {
    const page = await newPage();
    try {
      const url = `${URL}/docs/getting-started/quickstart`;
      await page.goto(url, { waitUntil: "networkidle" });
      const main = page.getByRole("main");
      const command = "npx @spinjs/dev init";
      expect(await main.locator("pre").first().innerText()).toBe(command);
      const md = await fetch(`${url}.md`);
      expect(md.headers.get("content-type")).toContain("text/markdown");
      const text = await md.text();
      expect(text).toContain(command);
      for (const guide of ["/docs/getting-started/design-systems#share-the-system-across-apps", "/docs/tooling/mcp"]) {
        const link = main.locator(`a[href="${guide}"]`);
        expect(text).toContain(`[${await link.innerText()}](${guide})`);
      }
      for (const example of ["React", "JavaScript"]) {
        const code = await main.getByRole("group", { name: example, exact: true }).locator("pre").innerText();
        expect(text).toContain(code);
      }
      const option = main.getByRole("checkbox", { name: "Email me a receipt" });
      await main.locator("label").filter({ hasText: "Email me a receipt" }).click();
      const fill = () => option.evaluate(async (node) => {
        await Promise.all(node.getAnimations().map((animation) => animation.finished));
        return getComputedStyle(node).backgroundColor;
      });
      const original = await fill();
      await page.getByRole("button", { name: "Appearance settings" }).click();
      const palette = page.getByRole("option", { name: "Graphite", exact: true });
      await palette.click();
      const changed = await fill();
      expect(changed).toBe(await palette.evaluate((node) => getComputedStyle(node).backgroundColor));
      expect(new Set([original, changed]).size).toBe(2);
      expect(await option.isChecked()).toBe(true);
      await page.keyboard.press("Escape");
      await main.locator('a[href$="#share-the-system-across-apps"]').click();
      const shared = page.getByRole("heading", { name: "Share the system across apps" });
      await shared.waitFor();
      expect(await shared.evaluate((node) => {
        const { top, bottom } = node.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight;
      })).toBe(true);
    } finally {
      await page.close();
    }
  }, 60000);

  const FIXTURE_IMPORTS = `import { ui } from "@spinjs/spin";
import { button, field } from "acme-ui/primitives";
import { tokens } from "acme-ui/tokens";`;
  const FIXTURE_FRUITS = `const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
];`;
  const FIXTURE_ENTRY = `import "acme-ui/styles.css";`;
  const FIXTURE_COMPONENTS_ENTRY = `import "acme-ui/components";`;
  const FIXTURE_VANILLA_FORM = `const form = document.createElement("form");
form.className = ui({ display: "grid", gap: tokens.spacing[4], padding: tokens.spacing[6] });

const heading = document.createElement("h1");
heading.textContent = "Delivery details";

const orderLabel = document.createElement("label");
orderLabel.htmlFor = "order";
orderLabel.textContent = "Order name";

const order = document.createElement("input");
order.id = "order";
order.className = field();
order.defaultValue = "Weekly box";

form.append(heading, orderLabel, order);`;
  const FIXTURE_RESET = `const reset = document.createElement("button");
reset.type = "reset";
reset.className = button({ tone: "primary" });
reset.textContent = "Reset name";

form.append(reset);
document.querySelector("#app")!.append(form);`;
  const FIXTURE_REACT_FORM = `    <form className={ui({ display: "grid", gap: tokens.spacing[4], padding: tokens.spacing[6] })}>
      <h1>Delivery details</h1>
      <label htmlFor="order">Order name</label>
      <input id="order" className={field()} defaultValue="Weekly box" />`;
  const FIXTURE_REACT_RESET = `      <button type="reset" className={button({ tone: "primary" })}>Reset name</button>
    </form>
  );
}`;
  const FIXTURES = {
    vanillaHtml: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Delivery details</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>`,
    reactEntry: `import { createRoot } from "react-dom/client";
${FIXTURE_ENTRY}
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(<App />);`,
    vanillaScreen: `${FIXTURE_ENTRY}
${FIXTURE_IMPORTS}
import { receiptOption } from "./receipt.ts";

${FIXTURE_VANILLA_FORM}
form.append(receiptOption());
${FIXTURE_RESET}`,
    reactScreen: `${FIXTURE_IMPORTS}
import { ReceiptOption } from "./receipt.tsx";

export default function App() {
  return (
${FIXTURE_REACT_FORM}
      <ReceiptOption />
${FIXTURE_REACT_RESET}`,
    componentsEntry: FIXTURE_COMPONENTS_ENTRY,
    vanillaSelectScreen: `${FIXTURE_ENTRY}
${FIXTURE_COMPONENTS_ENTRY}
${FIXTURE_IMPORTS}

${FIXTURE_FRUITS}

${FIXTURE_VANILLA_FORM}
const select = document.createElement("acme-select-basic");
select.id = "fruit";

const pick = document.createElement("p");
pick.id = "pick";
pick.textContent = "Current pick: Apple.";

form.append(select, pick);
${FIXTURE_RESET}

Object.assign(select, { items: fruits, value: ["apple"] });
select.addEventListener("value-change", (event) => {
  const { value } = (event as CustomEvent<{ value: string[] }>).detail;
  const current = fruits.find((fruit) => fruit.value === value[0]);
  document.querySelector("#pick")!.textContent = current
    ? \`Current pick: \${current.label}.\`
    : "Nothing picked yet.";
});`,
    selectScreen: `import { useState } from "react";
${FIXTURE_IMPORTS}

${FIXTURE_FRUITS}

export default function App() {
  const [value, setValue] = useState<string[]>(["apple"]);
  const current = fruits.find((fruit) => fruit.value === value[0]);

  return (
${FIXTURE_REACT_FORM}
      <acme-select-basic
        items={fruits}
        value={value}
        onvalue-change={(event) => setValue(event.detail.value)}
      />
      <p>{current ? \`Current pick: \${current.label}.\` : "Nothing picked yet."}</p>
${FIXTURE_REACT_RESET}`,
  };

  async function tryQuickstart(framework: "vanilla" | "React") {
    const vanilla = framework === "vanilla";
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
      if (!vanilla) {
        for (const name of ["react", "react-dom", "@types"]) {
          await symlink(join(repo, "apps/docs/node_modules", name), join(root, "node_modules", name), "dir");
        }
      }
      await writeFile(join(root, "package.json"), JSON.stringify({
        name: "quickstart-check", private: true, type: "module",
        dependencies: vanilla ? {} : { react: "^19" },
      }));
      await writeFile(join(root, "tsconfig.json"), JSON.stringify({
        compilerOptions: {
          target: "ES2022", module: "ESNext", moduleResolution: "bundler",
          jsx: "react-jsx", strict: true, skipLibCheck: true, noEmit: true,
          allowImportingTsExtensions: true,
        },
        include: ["src"],
      }));
      if (!vanilla) {
        await writeFile(join(root, "vite.config.ts"), 'import { defineConfig } from "vite";\nexport default defineConfig({});\n');
      }
      await writeFile(join(root, "index.html"), vanilla
        ? FIXTURES.vanillaHtml
        : '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
      const messages: string[] = [];
      const command = async (sample: string) => {
        const args = sample.replace(/^npx spin\s+/, "").split(/\s+/);
        const exit = await runSpin([...args, "--root", root], (line) => messages.push(line), (line) => messages.push(line));
        expect(exit, messages.join("\n")).toBe(0);
      };
      await command("npx spin init --yes --name acme --prefix acme --bundler vite --linter none");
      page = await newPage();
      await page.goto(`${URL}/docs/getting-started/quickstart`);
      const example = page.getByRole("group", { name: vanilla ? "JavaScript" : "React", exact: true });
      const receipt = (await example.locator("pre").innerText()).replaceAll("@<your-design-system>", "acme-ui");
      await writeFile(join(root, vanilla ? "src/receipt.ts" : "src/receipt.tsx"), receipt);
      const screen = join(root, vanilla ? "src/main.ts" : "src/App.tsx");
      if (!vanilla) await writeFile(join(root, "src/main.tsx"), FIXTURES.reactEntry);
      await writeFile(screen, vanilla ? FIXTURES.vanillaScreen : FIXTURES.reactScreen);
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
      await page.goto(preview.url.href);
      const option = page.getByRole("checkbox", { name: "Email me a receipt" });
      const fill = () => option.evaluate(async (input) => {
        await Promise.all(input.getAnimations().map((animation) => animation.finished));
        return getComputedStyle(input).backgroundColor;
      });
      const fieldFill = await fill();
      await page.getByText("Email me a receipt", { exact: true }).click();
      expect(await option.isChecked()).toBe(true);
      const reset = page.getByRole("button", { name: "Reset name" });
      expect(await fill()).toBe(await reset.evaluate((button) => getComputedStyle(button).backgroundColor));
      await option.press("Space");
      expect(await fill()).toBe(fieldFill);
      const name = page.getByLabel("Order name");
      await name.fill("One-off delivery");
      await page.getByRole("button", { name: "Reset name" }).click();
      expect(await name.inputValue()).toBe("Weekly box");
      await command("npx spin component copy select basic");
      if (!vanilla) {
        const entry = `${FIXTURES.componentsEntry}\n${FIXTURES.reactEntry}`;
        await writeFile(join(root, "src/main.tsx"), entry);
      }
      await writeFile(screen, vanilla ? FIXTURES.vanillaSelectScreen : FIXTURES.selectScreen);
      await build({ root, logLevel: "silent" });
      const typecheck = Bun.spawn([join(repo, "node_modules/.bin/tsc"), "-p", root], { stdout: "pipe", stderr: "pipe" });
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
  }

  for (const framework of ["vanilla", "React"] as const) {
    test(
      `the ${framework} quickstart builds a branded setting and the app can add a Select`,
      () => tryQuickstart(framework),
      120000,
    );
  }

  test("Bundler Setup gives readers and agents the same plugin and stylesheet imports", async () => {
    const page = await newPage();
    try {
      const url = `${URL}/docs/getting-started/install`;
      await page.goto(url, { waitUntil: "networkidle" });
      const markdown = await (await fetch(`${url}.md`)).text();
      const tabs = page.getByRole("tablist", { name: "Bundler" }).getByRole("tab");
      for (const tab of await tabs.all()) {
        const name = await tab.innerText();
        await tab.click();
        const code = await page.getByRole("tabpanel", { name, exact: true }).locator("pre").innerText();
        expect(code).toContain(`spin.${name.toLowerCase()}()`);
        expect(markdown).toContain(code);
      }
      const main = await page.getByRole("main").innerText();
      for (const statement of [
        'import designSystem from "./spin/index.ts";',
        'export default designSystem({ brand: "your-brand" });',
        'import "@<your-design-system>/styles.css";',
      ]) {
        expect(main).toContain(statement);
        expect(markdown).toContain(statement);
      }
    } finally {
      await page.close();
    }
  }, 60000);
});

describe("components world", () => {
  test("/components/button leads with a preview, editable code, and a style reference", async () => {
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
    expect(body).toContain("Style reference");
    await page.goto(`${URL}/components/badge`, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    const badgeBody = await page.locator("main").first().innerText();
    expect(badgeBody).toContain("Style reference");
    await page.close();
  }, 60000);

  test("/components/select leads with a live Select and its contract", async () => {
    const page = await newPage();
    await page.goto(`${URL}/components/select`, {
      waitUntil: "networkidle",
    });
    const fruit = page.locator("select-basic").getByRole("combobox", { name: "Fruit" });
    await fruit.click();
    await page.locator("select-basic").getByRole("option", { name: "Apple", exact: true }).click();
    expect(await fruit.innerText()).toBe("Apple");
    const contract = page.getByRole("main");
    expect(await contract.innerText()).toMatch(/\bitems\b/);
    const change = contract.getByRole("row").filter({ has: page.getByRole("cell", { name: "value-change", exact: true }) });
    expect(await change.getByRole("cell").allInnerTexts()).toEqual(["value-change", "onValueChange"]);
    await contract.getByRole("button", { name: "Code", exact: true }).first().click();
    const code = await contract.locator("section pre").filter({ hasText: "@spinjs/spin/select" }).first().innerText();
    expect(code).toContain('from "@<your-design-system>/primitives"');
    expect(code).toContain('from "@<your-design-system>/icons"');
    await page.close();
  }, 60000);

  test("the Stacked radio specimen shows authored class calls in Code", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/radio`, { waitUntil: "domcontentloaded" });
      const stacked = page.getByRole("region", { name: "Stacked" });
      await stacked.getByRole("radio", { name: "staging", exact: true }).check();
      expect(await stacked.getByRole("radio", { name: "staging", exact: true }).isChecked()).toBe(true);
      await stacked.getByRole("button", { name: "Code", exact: true }).click();
      const code = stacked.locator("pre");
      await code.waitFor();
      const text = await code.innerText();
      expect(text).toContain('import { label, radio } from "@<your-design-system>/primitives"');
      expect(text).toContain('import { ui } from "@spinjs/spin"');
      expect(text).toContain('import { tokens } from "@<your-design-system>/tokens"');
      expect(text).toContain('flexDirection: "column"');
      expect(text).toContain("class={label({})}");
      expect(text).toContain("class={radio({})}");
      expect(text).toContain('name="stack"');
    } finally {
      await page.close();
    }
  }, 30000);

  test("catalog examples include the imports for slots, icons and switches", async () => {
    const page = await newPage();
    try {
      for (const [slug, binding, module] of [
        ["card", "card", "primitives"],
        ["icon", "icon", "icons"],
        ["switch", "switchInput", "primitives"],
      ] as const) {
        await page.goto(`${URL}/components/${slug}`);
        const main = page.getByRole("main");
        await main.getByRole("button", { name: "Code", exact: true }).first().click();
        const code = await main.locator("section pre").filter({ hasText: `${binding}(` }).first().innerText();
        const statement = code.split("\n").find((line) => line.includes(`from "@<your-design-system>/${module}"`));
        expect(statement).toMatch(new RegExp(`\\b${binding}\\b`));
      }
    } finally {
      await page.close();
    }
  }, 30000);

  test("the shortcut field fits at 320 px and paints one focus outline", async () => {
    const page = await newPage();
    try {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`${URL}/components/label`, { waitUntil: "domcontentloaded" });
      const search = page.getByRole("searchbox", { name: "Search services" });
      await search.press("s");
      expect(await search.inputValue()).toBe("s");
      const geometry = await search.evaluate((node) => {
        const group = node.parentElement!;
        const right = node.getBoundingClientRect().right;
        const key = group.querySelector("kbd")!.getBoundingClientRect();
        return {
          outline: getComputedStyle(group).outlineStyle,
          outlines: [node, group].filter((part) => getComputedStyle(part).outlineStyle === "solid").length,
          fits: right <= key.left && key.right < group.getBoundingClientRect().right,
        };
      });
      expect(geometry).toEqual({ outline: "solid", outlines: 1, fits: true });
    } finally {
      await page.close();
    }
  }, 30000);

  test("menus cover the next specimen and keep nested options reachable on mobile", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/menu`, { waitUntil: "domcontentloaded" });
      const icons = page.locator("menu-icons");
      await icons.getByRole("button", { name: "Deploy" }).click();
      await icons.getByRole("menuitem", { name: "View logs" }).hover();
      const coversRelease = await icons.getByRole("menu").evaluate((menu) => {
        const next = document.querySelector("menu-nested button")!.getBoundingClientRect();
        const rect = menu.getBoundingClientRect();
        const x = (Math.max(rect.left, next.left) + Math.min(rect.right, next.right)) / 2;
        const y = (Math.max(rect.top, next.top) + Math.min(rect.bottom, next.bottom)) / 2;
        return menu.contains(document.elementFromPoint(x, y))
          && x >= next.left && x <= next.right && y >= next.top && y <= next.bottom;
      });
      expect(coversRelease).toBe(true);
      await page.keyboard.press("Escape");

      await page.setViewportSize({ width: 320, height: 800 });
      const release = page.locator("menu-nested").getByRole("button", { name: "Release" });
      await release.click();
      await page.getByRole("menuitem", { name: "Notify", exact: true }).hover();
      await page.getByRole("menuitem", { name: "Page on-call", exact: true }).click();
      expect(await release.getAttribute("aria-expanded")).toBe("false");
    } finally {
      await page.close();
    }
  }, 30000);

  test("the async list keeps the filter and its actions usable at 320 px", async () => {
    const page = await newPage();
    try {
      await page.setViewportSize({ width: 320, height: 780 });
      await page.addInitScript(() => localStorage.setItem("spin:theme", "material"));
      await page.goto(`${URL}/components/async-list`, { waitUntil: "domcontentloaded" });
      const specimen = page.locator("async-list-basic");
      const filter = specimen.getByRole("textbox", { name: "Filter" });
      await filter.fill("Ada");
      await specimen.getByText("Ada Lovelace", { exact: true }).waitFor();
      const clear = specimen.getByRole("button", { name: /clear/i });
      for (const action of [clear, specimen.getByRole("button", { name: /reload/i })]) {
        const text = await action.evaluate((node) => {
          const word = document.createRange();
          word.selectNodeContents(node);
          return { lines: word.getClientRects().length, right: word.getBoundingClientRect().right };
        });
        expect(text.lines).toBe(1);
        expect(text.right).toBeLessThanOrEqual(320);
      }
      await clear.click();
      expect(await filter.inputValue()).toBe("");
      await specimen.getByText("Grace Hopper", { exact: true }).waitFor();
    } finally {
      await page.close();
    }
  }, 30000);

  test("the visible floating panel corner resizes both axes and can close after maximizing", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/floating-panel`, { waitUntil: "domcontentloaded" });
      const specimen = page.locator("floating-panel-basic");
      const panel = specimen.locator("[data-part='content']");
      const grip = specimen.locator("[data-edge='se']");
      await grip.scrollIntoViewIfNeeded();
      await grip.evaluate((node) => node.scrollIntoView({ block: "center" }));
      await page.waitForFunction(
        () => {
          const spec = document.querySelector("floating-panel-basic");
          const content = spec?.querySelector("[data-part='content']")?.getBoundingClientRect();
          const grip = spec?.querySelector("[data-edge='se']")?.getBoundingClientRect();
          return !!content && !!grip && Math.abs(grip.bottom - content.bottom) < 2 &&
            Math.abs(grip.right - content.right) < 2;
        },
        undefined,
        { timeout: 5000 },
      );
      const handle = (await grip.boundingBox())!;
      const before = (await panel.boundingBox())!;
      const x = handle.x + handle.width / 2;
      const y = handle.y + handle.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 75, y + 55, { steps: 5 });
      await page.mouse.up();
      const resized = (await panel.boundingBox())!;
      expect(resized.width).toBeGreaterThan(before.width + 20);
      expect(resized.height).toBeGreaterThan(before.height + 15);

      await specimen.getByRole("button", { name: "Maximize", exact: true }).click();
      await specimen.locator("[data-part='content'][data-stage='maximized']").waitFor();
      await page.setViewportSize({ width: 360, height: 780 });
      const fitting = (await panel.boundingBox())!;
      expect(fitting.x + fitting.width).toBeLessThanOrEqual(360);
      await specimen.getByRole("button", { name: "Close", exact: true }).click();
      expect(await specimen.getByRole("button", { name: "Open panel" }).getAttribute("aria-expanded")).toBe("false");
    } finally {
      await page.close();
    }
  }, 30000);

  test("pricing calendar drills from dates into months and years", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/date-picker`, { waitUntil: "domcontentloaded" });
      const sample = page.locator("date-picker-pricing");
      await sample.getByRole("button", { name: "Date", exact: true }).click();
      const grid = sample.getByRole("grid");
      const view = sample.locator("[data-part='view']");
      const columns = () => grid.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(" ").length);
      expect(await columns()).toBe(7);
      await view.click();
      expect(await columns()).toBe(3);
      await view.click();
      expect(await columns()).toBe(4);
    } finally {
      await page.close();
    }
  }, 30000);

  test("carousel slide targets stay centered and clickable at 320 px", async () => {
    const page = await newPage();
    try {
      await page.setViewportSize({ width: 320, height: 780 });
      await page.addInitScript(() => localStorage.setItem("spin:theme", "material"));
      await page.goto(`${URL}/components/carousel`, { waitUntil: "domcontentloaded" });
      const specimen = page.locator("carousel-autoplay");
      await specimen.getByRole("button", { name: "Stop slide rotation" }).click();
      const group = specimen.getByRole("group", { name: "Slides", exact: true });
      const first = group.getByRole("button", { name: /^1 of 3/ });
      const last = group.getByRole("button", { name: /^3 of 3/ });
      const [rail, left, right] = await Promise.all([group.boundingBox(), first.boundingBox(), last.boundingBox()]);
      const center = (left!.x + right!.x + right!.width) / 2;
      expect(Math.abs(center - (rail!.x + rail!.width / 2))).toBeLessThanOrEqual(1);
      expect(right!.width).toBeGreaterThanOrEqual(24);
      await last.click();
      expect(await last.getAttribute("aria-current")).toBe("true");
    } finally {
      await page.close();
    }
  }, 30000);

  test("timer examples count down and expose working pause and resume controls", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/timer`, { waitUntil: "domcontentloaded" });
      const readOnly = page.locator("timer-minimal").getByRole("timer");
      await readOnly.waitFor();
      expect(await readOnly.getAttribute("data-state")).toBe("running");
      const first = await readOnly.getAttribute("aria-label");
      await page.waitForFunction(
        (value) => document.querySelector("timer-minimal [role=timer]")?.getAttribute("aria-label") !== value,
        first,
      );
      expect(await readOnly.getAttribute("aria-label")).toMatch(/00:04:[0-5]\d$/);

      const compact = page.locator("timer-compact");
      const clock = compact.getByRole("timer");
      expect(await clock.getAttribute("aria-label")).toMatch(/00:15:00$/);
      await compact.getByRole("button", { name: "Start", exact: true }).click();
      await compact.getByRole("button", { name: "Pause", exact: true }).click();
      expect(await clock.getAttribute("data-state")).toBe("paused");
      await compact.getByRole("button", { name: "Resume", exact: true }).click();
      expect(await clock.getAttribute("data-state")).toBe("running");
    } finally {
      await page.close();
    }
  }, 30000);

  test("PIN examples leave Code navigation usable after entering a digit", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/pin-input`, { waitUntil: "domcontentloaded" });
      const preview = page.locator("pin-input-basic");
      const digit = preview.locator("input").first();
      await digit.press("2");
      expect(await digit.inputValue()).toBe("2");
      expect((await digit.boundingBox())!.width).toBeLessThanOrEqual(48);
      const region = page.getByRole("region", { name: "Basic" });
      const code = region.getByRole("button", { name: "Code", exact: true });
      await code.click();
      expect(await code.getAttribute("aria-pressed")).toBe("true");
      expect(await region.locator("pre").innerText()).toContain("s.Input(");
      expect(await code.evaluate((node) => node === document.activeElement)).toBe(true);
    } finally {
      await page.close();
    }
  }, 30000);

  test("the slider thumb moves with a real pointer drag", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/slider`, { waitUntil: "domcontentloaded" });
      for (const [host, dx, dy] of [["slider-basic", 120, 0], ["slider-equalizer", 0, -40]] as const) {
        const thumb = page.locator(host).getByRole("slider").first();
        await thumb.scrollIntoViewIfNeeded();
        const box = (await thumb.boundingBox())!;
        const before = Number(await thumb.getAttribute("aria-valuenow"));
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y + dy, { steps: 6 });
        await page.mouse.up();
        await page.waitForFunction(
          ({ host, before }) => Number(document.querySelector(`${host} [role=slider]`)?.getAttribute("aria-valuenow")) > before,
          { host, before },
          { timeout: 5000 },
        );
        const dragged = Number(await thumb.getAttribute("aria-valuenow"));
        await thumb.press(dy === 0 ? "ArrowLeft" : "ArrowDown");
        expect(Number(await thumb.getAttribute("aria-valuenow"))).toBe(dragged - 1);
      }
    } finally {
      await page.close();
    }
  }, 30000);

  test("dark buttons visibly respond to hover, press, and keyboard focus", async () => {
    const page = await newPage();
    try {
      await page.addInitScript(() => {
        localStorage.setItem("spin:theme", "minimal");
        localStorage.setItem("spin:mode", "dark");
      });
      await page.goto(`${URL}/components/button`, { waitUntil: "domcontentloaded" });
      const deploy = page.locator("main").getByRole("button", { name: "Deploy", exact: true });
      await deploy.waitFor();
      expect(await page.locator("html").getAttribute("data-mode")).toBe("dark");
      const paint = () => deploy.evaluate(async (node) => {
        const style = getComputedStyle(node);
        void style.backgroundColor;
        await Promise.all(node.getAnimations().map((animation) => animation.finished.catch(() => {})));
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const context = canvas.getContext("2d")!;
        context.fillStyle = style.backgroundColor;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
        return {
          lightness: (red! + green! + blue!) / 3,
          y: node.getBoundingClientRect().top,
        };
      });
      await deploy.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      const rest = await paint();
      await deploy.hover();
      const hover = await paint();
      expect(hover.lightness - rest.lightness).toBeGreaterThan(12);
      await page.mouse.down();
      const pressed = await paint();
      await page.mouse.up();
      expect(pressed.lightness - hover.lightness).toBeGreaterThan(8);
      expect(pressed.y - hover.y).toBeGreaterThanOrEqual(1);
      await page.getByRole("button", { name: "Copy the Button example", exact: true }).focus();
      await page.keyboard.press("Tab");
      expect(await deploy.evaluate((node) => node === document.activeElement && node.matches(":focus-visible"))).toBe(true);
    } finally {
      await page.close();
    }
  }, 30000);
});

describe("guide demos", () => {
  test("the language preview shows the primary color for each mode without switching the page", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/theme/overview`, { waitUntil: "networkidle" });
      const main = page.getByRole("main");
      await main.getByRole("button", { name: "minimal", exact: true }).click();
      const preview = main.getByRole("group", { name: "Preview mode" });
      const pageMode = await page.locator("html").getAttribute("data-mode");
      const colors = new Set<string>();
      for (const mode of ["light", "dark"]) {
        await preview.getByRole("button", { name: mode }).click();
        const primary = main.getByRole("figure", { name: "color.primary" });
        const color = await primary.evaluate((node) => {
          const ctx = document.createElement("canvas").getContext("2d")!;
          ctx.fillStyle = getComputedStyle(node.querySelector("[aria-hidden]")!).backgroundColor;
          return ctx.fillStyle;
        });
        expect(await primary.innerText()).toContain(color);
        expect(await page.locator("html").getAttribute("data-mode")).toBe(pageMode);
        colors.add(color);
      }
      expect(colors.size).toBe(2);
    } finally {
      await page.close();
    }
  }, 30000);

  test("the current article marker follows the selected design language", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/why`, { waitUntil: "networkidle" });
      const title = await page.getByRole("main").getByRole("heading", { level: 1 }).innerText();
      const rail = page.getByRole("navigation", { name: "Documentation" });
      const article = rail.getByRole("link", { name: title, exact: true });
      expect(await article.getAttribute("href")).toBe("/docs/getting-started/overview");

      await page.getByRole("button", { name: "Appearance settings" }).click();
      const colors = new Set<string>();
      for (const name of ["Material", "Editorial"]) {
        const option = page.getByRole("option", { name, exact: true });
        await option.click();
        const marker = await article.evaluate(async (link) => {
          await Promise.all(link.getAnimations().map((animation) => animation.finished));
          return getComputedStyle(link).borderInlineStartColor;
        });
        expect(marker).toBe(await option.evaluate((node) => getComputedStyle(node).backgroundColor));
        colors.add(marker);
      }
      expect(colors.size).toBe(2);
    } finally {
      await page.close();
    }
  }, 30000);

  test("inline previews fit without internal scrolling and use themed scrollbars", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/utilities/overview`, {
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
    await frame!.getByRole("heading").waitFor();
    const bar = frame!.getByRole("progressbar", { name: "Rollout progress" });
    expect(await bar.evaluate((node) => (node as HTMLProgressElement).position)).toBe(34 / 50);
    const measure = () =>
      frame!.evaluate(() => {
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
    // The shell reports its content height and the host resizes the frame;
    // poll until the reported height lands instead of measuring mid-resize.
    let preview = await measure();
    const fitDeadline = Date.now() + 10_000;
    while (preview.scrollHeight > preview.clientHeight + 1 && Date.now() < fitDeadline) {
      await page.waitForTimeout(100);
      preview = await measure();
    }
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

  test("the address layout responds to viewport width and the reader's spacing choice", async () => {
    const page = await newPage();
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${URL}/docs/utilities/overview`, { waitUntil: "networkidle" });
      const addresses = page.getByRole("group", { name: "Addresses", exact: true });
      const layout = () => addresses.evaluate((grid) => {
        const [first, second] = Array.from(grid.children, (child) => child.getBoundingClientRect());
        return { across: second!.left > first!.left, gap: second!.top - first!.bottom };
      });
      const regular = await layout();
      expect(regular.gap).toBeGreaterThan(0);
      await page.getByRole("button", { name: "Compact spacing" }).click();
      const compact = await layout();
      expect(compact.gap).toBeGreaterThan(0);
      expect(compact.gap).toBeLessThan(regular.gap);
      await page.setViewportSize({ width: 1280, height: 900 });
      expect((await layout()).across).toBe(true);
    } finally {
      await page.close();
    }
  }, 30000);

  test("the Utility Catalog finds CSS spellings, style controls and state keys", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/utilities/catalog`, { waitUntil: "networkidle" });
      const main = page.getByRole("main");
      const search = main.getByRole("searchbox", { name: "Find a property or key" });
      const status = main.getByRole("status");
      await status.filter({ hasText: "CSS properties" }).waitFor();
      expect(await main.getByRole("heading", { name: "Style controls", exact: true }).isVisible())
        .toBe(true);

      await search.fill("background-color");
      await status.filter({ hasText: "1 property" }).waitFor();
      expect(await main.locator("code").filter({ hasText: /^backgroundColor$/ }).count()).toBe(1);

      await search.fill("border radius");
      await status.filter({ hasText: "1 property" }).waitFor();
      expect(await main.locator("code").filter({ hasText: /^borderRadius$/ }).count()).toBe(1);

      await search.fill("textStyle");
      await status.filter({ hasText: "Style controls" }).waitFor();
      expect(await main.innerText()).toContain('textStyle: "body"');

      await search.fill("hover");
      await status.filter({ hasText: "Style controls" }).waitFor();
      expect(await main.locator("li code").filter({ hasText: /^hover$/ }).count()).toBe(1);

      await main.getByRole("button", { name: "Clear search" }).click();
      expect(await search.inputValue()).toBe("");
      await status.filter({ hasText: "CSS properties" }).waitFor();

      await search.fill("zzz-not-a-property");
      await status.filter({ hasText: "No matching properties or keys" }).waitFor();

      const markdown = await fetch(`${URL}/docs/utilities/catalog.md`);
      expect(markdown.ok).toBe(true);
      const text = await markdown.text();
      expect(text).toContain("## Style controls");
      expect(text).toContain("### State keys");
      expect(text).toContain("Only valid inside a pseudo-element state");
    } finally {
      await page.close();
    }
  }, 60000);

  test("the styling guide opens the playground in the reader’s chosen framework", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/utilities/overview`, { waitUntil: "networkidle" });
      await page.getByRole("combobox", { name: "Example framework" }).selectOption({ label: "Vue" });
      await page.getByRole("button", { name: "Show source" }).click();
      const source = page.getByRole("group", { name: "src/App.vue" }).locator("pre");
      expect(await source.innerText()).toContain('from "playground-ui/tokens"');
      await page.getByRole("link", { name: "Open in Playground" }).click();
      const frameworks = page.getByRole("group", { name: "framework" });
      expect(await frameworks.getByRole("button", { name: "Vue" }).getAttribute("aria-pressed"))
        .toBe("true");
    } finally {
      await page.close();
    }
  }, 30000);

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

  test("/docs/components/element-api mounts docs-select with live state", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/components/element-api`, {
      waitUntil: "networkidle",
    });
    const demo = page.locator("#guide-components-demo");
    await demo.waitFor({ state: "attached" });
    await page.getByRole("button", { name: "setOpen(true)" }).click();
    const body = await page.locator("main").first().innerText();
    expect(body).toContain("Open: true");
    expect(body).toContain("open-change → true");
    await page.close();
  }, 60000);

  test("Select keeps the previous choice on Escape and commits the highlight on Enter", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/components/machines`, { waitUntil: "networkidle" });
      const demo = page.getByRole("group", { name: "Select machine" });
      const send = (name: string) => demo.getByRole("button", { name, exact: true }).click();
      const read = (name: string) => demo.getByRole("status", { name }).innerText();
      await send("Open");
      await send("Next option");
      expect(await read("State")).toBe("open");
      expect(await read("Highlighted")).toBe("8:00 pm");
      expect(await read("Selected")).toBe("6:00 pm");
      await send("Escape");
      expect(await read("State")).toBe("focused");
      expect(await read("Selected")).toBe("6:00 pm");
      await send("Open");
      expect(await read("Highlighted")).toBe("6:00 pm");
      await send("Next option");
      await send("Enter");
      expect(await read("Selected")).toBe("8:00 pm");
      expect(await read("State")).toBe("focused");
    } finally {
      await page.close();
    }
  }, 30000);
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

  test("search opens a guide by code, CLI flag or tool name and Back restores the article title", async () => {
    const page = await newPage();
    try {
      const start = `${URL}/docs/getting-started/overview`;
      await page.goto(start, { waitUntil: "networkidle" });
      expect(await page.title()).toContain("Why Spin?");
      for (const [term, title, route] of [
        ["autoFit", "Patterns", "/docs/utilities/patterns"],
        ["--specifier-prefix", "CLI Reference", "/docs/tooling/cli"],
        ["brand_draft", "Working with agents", "/docs/tooling/mcp"],
      ] as const) {
        await page.keyboard.press("Control+k");
        const dialog = page.getByRole("dialog");
        await dialog.getByRole("combobox").fill(term);
        await dialog.getByRole("option", { selected: true }).filter({ hasText: title }).waitFor();
        await page.keyboard.press("Enter");
        await page.waitForURL(`${URL}${route}`);
        await page.getByRole("main").getByRole("heading", { name: title, exact: true }).waitFor();
        expect(await page.title()).toContain(title);
        await page.goBack();
        await page.waitForURL(start);
        expect(await page.title()).toContain("Why Spin?");
      }
    } finally {
      await page.close();
    }
  }, 45000);

  test("svelte search surfaces and navigates to the element API guide", async () => {
    const page = await newPage();
    await page.goto(`${URL}/docs/getting-started/overview`, {
      waitUntil: "networkidle",
    });
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ state: "visible" });
    await page.getByRole("combobox").fill("svelte");
    const option = page.getByRole("option", { name: /Element API/ });
    await option.first().waitFor({ state: "visible", timeout: 10000 });
    await option.first().click();
    await page.waitForURL("**/docs/components/element-api", {
      timeout: 10000,
    });
    const h1 = await page.locator("main h1").first().textContent();
    expect(h1?.trim()).toBe("Element API");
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

  test("Studio opens across the window and returns to the site", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/studio`);
      const workspace = page.getByRole("main").locator("iframe");
      const frame = workspace.contentFrame();
      const bar = frame.locator("header").first();
      await bar.waitFor({ timeout: 30000 });
      const nav = frame.locator('[data-testid="studio-nav"]').first();
      await nav.waitFor({ timeout: 30000 });
      const bounds = await nav.boundingBox();
      const toolbar = await bar.boundingBox();
      expect(bounds!.y).toBeGreaterThanOrEqual(toolbar!.y);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(toolbar!.y + toolbar!.height + 1);
      expect(await workspace.evaluate((frame) => {
        const { left, right, bottom } = frame.getBoundingClientRect();
        return [left, innerWidth - right, innerHeight - bottom];
      })).toEqual([0, 0, 0]);
      await page.getByRole("link", { name: "Back to Spin" }).click();
      await page.waitForURL(`${URL}/`);
      await page.getByRole("button", { name: /Quickstart/ }).click();
      await page.waitForURL("**/docs/getting-started/quickstart");
    } finally {
      await page.close();
    }
  }, 60000);
});
