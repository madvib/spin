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
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";
import { DOCS_GROUPS, TOP_SECTIONS } from "../shell/nav.ts";

const PORT = Number(process.env.DOCS_PORT ?? "5221");
const URL = `http://localhost:${PORT}`;
const PREVIEW = process.env.DOCS_PREVIEW === "1";
// No hardcoded build path: playwright-core resolves the build matching
// its own version from its registry. A stale pinned binary (1572 against
// playwright 1.66) dies in Juggler before the first assertion.
const FIREFOX = process.env.SPIN_FIREFOX;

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

  test("the adoption guide explains how to migrate copied 0.2 components", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/docs/getting-started/paths`, { waitUntil: "networkidle" });
      expect(
        await page.getByRole("heading", { name: "Upgrading from 0.2 alpha" }).innerText(),
      ).toContain("Upgrading from 0.2 alpha");
      const text = await page.locator("main").innerText();
      expect(text).toContain("src/lib/components");
      expect(text).toContain("acme-ui/components");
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
      expect(await tabs.getByRole("tab", { name: "Bun" }).getAttribute("aria-selected")).toBe(
        "true",
      );
      expect(await page.locator("main pre").nth(1).innerText()).toContain("spin.bun()");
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
        "npm install -D @spinjs/dev\nnpm install @spinjs/runtime",
      );
    } finally {
      await page.close();
    }
  }, 60000);

  // Screen fixtures for the story drill below. The quickstart page itself is
  // a wiring reference now; these guard that a first screen built from the
  // documented imports still works end to end.
  const FIXTURE_IMPORTS = `import { ui } from "@spinjs/runtime";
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

${FIXTURE_VANILLA_FORM}
${FIXTURE_RESET}`,
    reactScreen: `${FIXTURE_IMPORTS}

export default function App() {
  return (
${FIXTURE_REACT_FORM}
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
      await command(GETTING_STARTED_SNIPPETS.initAcme);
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
      page = await newPage();
      await page.goto(preview.url.href);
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
      `the ${framework} quickstart builds and updates the order when a fruit is selected`,
      () => tryQuickstart(framework),
      120000,
    );
  }

  const TABS = [
    "Vite",
    "Rspack",
    "webpack",
    "Rollup",
    "Rolldown",
    "esbuild",
    "Bun",
  ] as const;
  for (const href of ["/docs/getting-started/install"] as const) {
    test(`${href} switches between all supported bundlers`, async () => {
      const page = await newPage();
      await page.goto(`${URL}${href}`, { waitUntil: "networkidle" });
      const tablist = page.getByRole("tablist", { name: "Bundler" });
      await tablist.scrollIntoViewIfNeeded();
      const seen = new Set<string>();
      for (const name of TABS) {
        await tablist.getByRole("tab", { name }).click();
        const code = await page.locator("main pre").nth(1).innerText();
        expect(code.length).toBeGreaterThan(0);
        seen.add(name);
      }
      expect([...seen].sort()).toEqual([...TABS].sort());
      await page.close();
    }, 60000);
  }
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
    const body = await page.locator("main").first().innerText();
    expect(body).toContain("Props & events");
    expect(body).toContain("Props");
    expect(body).toContain("Events");
    await page.close();
  }, 60000);

  test("the Stacked radio specimen shows authored class calls in Code", async () => {
    const page = await newPage();
    try {
      await page.goto(`${URL}/components/radio`, { waitUntil: "domcontentloaded" });
      const stacked = page.locator("main section").filter({
        has: page.getByRole("radiogroup", { name: "Stacked", exact: true }),
      });
      await stacked.getByRole("radio", { name: "staging", exact: true }).check();
      expect(await stacked.getByRole("radio", { name: "staging", exact: true }).isChecked()).toBe(true);
      await stacked.getByRole("button", { name: "Code", exact: true }).click();
      const code = page.locator("main section pre").filter({ hasText: 'aria-label="Stacked"' });
      await code.waitFor();
      const text = await code.innerText();
      expect(text).toContain('flexDirection: "column"');
      expect(text).toContain("class={label({})}");
      expect(text).toContain("class={radio({})}");
      expect(text).toContain('name="stack"');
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
      const section = page.locator("main section").filter({
        has: page.getByRole("button", { name: "Copy the Basic example", exact: true }),
      });
      const code = section.getByRole("button", { name: "Code", exact: true });
      await code.click();
      expect(await code.getAttribute("aria-pressed")).toBe("true");
      expect(await section.locator("pre").innerText()).toContain("s.Input(");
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
