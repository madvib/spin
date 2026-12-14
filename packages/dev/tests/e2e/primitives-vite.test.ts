import { test } from "bun:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { chromium } from "playwright-core";
import { build } from "vite";
import { initProject } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";
import { PRIMITIVES } from "@spinjs/primitives/definitions";

const REPO_ROOT = join(import.meta.dir, "../../../..");
const ROLLUP_BUILD = `import { rollup } from "rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import esbuild from "rollup-plugin-esbuild";
import config from "./rollup.config.mjs";
const css = { name: "test-css", transform(code: string, id: string) { if (id.endsWith(".css")) return { code: 'const style=document.createElement("style"); style.textContent=' + JSON.stringify(code) + '; document.head.appendChild(style);', map: null }; } };
const bundle = await rollup({ input: "src/main.ts", plugins: [...config.plugins, css, nodeResolve(), esbuild()] });
await bundle.write({ file: "dist/main.js", format: "es" });
`;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};



async function serve(root: string): Promise<{ server: Server; url: string }> {
  const server = createServer(async (req, res) => {
    const path = (req.url ?? "/").split("?")[0]!;
    const file = join(root, "dist", path === "/" ? "index.html" : path);
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(
    address !== null && typeof address !== "string",
    "the preview server has a port",
  );
  return { server, url: `http://127.0.0.1:${address.port}/` };
}

test("translate utilities compose their axes and negate exactly once through Vite", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-translate-vite-"));
  let server: Server | undefined;
  try {
    await mkdir(join(root, "src"), { recursive: true });
    const made = await initProject({
      root,
      name: "brand",
      language: "minimal",
      bundler: "vite",
    });
    assert.equal(made.error, null, made.error ?? "");
    await writeFile(
      join(root, "src", "main.ts"),
      [
        'import "brand-ui/styles.css";',
        'import { mul, pct, translate, translateX, ui } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "@spinjs/theme/tokens";',
        "const paint = (id: string, cls: string): void => {",
        "  document.getElementById(id)?.classList.add(...cls.split(\" \"));",
        "};",
        "paint(\"host\", ui({ position: \"relative\", height: tokens.spacing[64], width: tokens.spacing[64] }));",
        "const box = ui({ position: \"absolute\", insetInlineStart: 0, top: 0, height: tokens.spacing[16], width: tokens.spacing[16] });",
        "paint(\"negative-x\", `${box} ${ui({ translate: translateX(pct(-100)) })}`);",
        "paint(\"half-y\", `${box} ${ui({ translate: translate(0, pct(50)) })}`);",
        "paint(\"composed\", `${box} ${ui({ translate: translate(tokens.spacing[4], mul(tokens.spacing[4], -1)) })}`);",
        "paint(\"parent\", `${box} ${ui({ translate: translateX(tokens.spacing[4]) })}`);",
        "paint(\"child\", ui({ height: tokens.spacing[4], width: tokens.spacing[4], translate: translate(0, tokens.spacing[4]) }));",
        "paint(\"plain-y\", ui({ translate: translate(0, tokens.spacing[4]) }));",
        "",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(root, "index.html"),
      [
        '<!doctype html><html><head><meta charset="utf-8">',
        '<script type="module" src="/src/main.ts"></script></head><body>',
        '<div id="host">',
        '<div id="negative-x"></div>',
        '<div id="half-y"></div>',
        '<div id="composed"></div>',
        '<div id="parent">',
        '<div id="child"></div>',
        "</div>",
        '<div id="plain-y"></div>',
        "</div></body></html>\n",
      ].join(""),
      "utf8",
    );

    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite()],
      build: { outDir: "dist", emptyOutDir: true },
    });

    const preview = await serve(root);
    server = preview.server;
    const browser = await chromium.launch({
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    try {
      const page = await browser.newPage();
      await page.goto(preview.url, { waitUntil: "load" });
      await page.waitForFunction(
        () =>
          getComputedStyle(document.getElementById("half-y")!).translate !==
          "none",
      );
      const offsets = await page.evaluate(() => {
        const host = document.getElementById("host")!;
        const origin = host.getBoundingClientRect();
        const token = document.createElement("div");
        token.style.width = "var(--spacing-4)";
        host.append(token);
        const spacing = token.getBoundingClientRect().width;
        token.remove();
        const offset = (id: string) => {
          const box = document.getElementById(id)!.getBoundingClientRect();
          return { x: box.left - origin.left, y: box.top - origin.top };
        };
        const parent = document
          .getElementById("parent")!
          .getBoundingClientRect();
        const child = document.getElementById("child")!.getBoundingClientRect();
        return {
          spacing,
          negativeX: offset("negative-x"),
          halfY: offset("half-y"),
          composed: offset("composed"),
          child: { x: child.left - parent.left, y: child.top - parent.top },
          plainY: offset("plain-y"),
        };
      });

      assert.deepEqual(offsets.negativeX, { x: -64, y: 0 });
      assert.deepEqual(offsets.halfY, { x: 0, y: 32 });
      assert.deepEqual(offsets.composed, {
        x: offsets.spacing,
        y: -offsets.spacing,
      });
      assert.deepEqual(offsets.child, { x: 0, y: offsets.spacing });
      assert.deepEqual(offsets.plainY, { x: 0, y: offsets.spacing });
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

test("results cards reflow in a narrow pane and keep wide data reachable", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-results-vite-"));
  let server: Server | undefined;
  try {
    const made = await initProject({ root, name: "brand", language: "minimal", bundler: "vite" });
    assert.equal(made.error, null, made.error ?? "");
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "index.html"), `<!doctype html><html lang="en"><head>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      </head><body><main id="pane">
        <article id="results">
          <figure id="photo"><figcaption>Delivery routes</figcaption></figure>
          <header>
            <div><h1>Upcoming deliveries in the north district</h1><p>Review delivery windows before dispatch.</p></div>
            <div id="actions"><button type="button">Review delayed deliveries</button></div>
          </header>
          ${(["sm", "md", "lg"] as const).map((size) => `<div data-density="${size}">
            <input aria-label="${size} address" placeholder="Search addresses">
            <select aria-label="${size} route"><option>North</option></select>
            <button type="button">Filter</button>
          </div>`).join("")}
          <select id="all-routes" size="3" aria-label="Regional routes">
            <option>North</option><option>South</option><option>West</option>
          </select>
          <div role="region" aria-label="Delivery results" tabindex="0">
            <table><caption>Delivery windows</caption><thead><tr>
              <th scope="col">Address</th><th scope="col">Carrier</th><th scope="col">Delivery window</th><th scope="col">Confirmation status</th>
            </tr></thead><tbody><tr>
              <td>Studio entrance, 4280 Beacon Avenue</td><td>North District Courier Service</td><td>Tuesday, 9:00 AM – 11:30 AM</td><td>Confirmed by resident</td>
            </tr></tbody></table>
          </div>
          <div id="metric"><span id="metric-value">4,268,713,640,000 requests</span></div>
          <figure id="route"><figcaption>Route summary</figcaption></figure>
        </article>
        <button id="narrow" type="button">Narrow pane</button>
        <button id="enlarge" type="button">Enlarge text</button>
      </main><script type="module" src="/src/main.ts"></script></body></html>`);
    await writeFile(join(root, "src", "main.ts"), `
      import "brand-ui/styles.css";
      import { button, card, field, scrollArea, stat, table } from "brand-ui/primitives";
      import { Row, cx, flex, pct, rem, ui } from "@spinjs/runtime";
      import { tokens } from "brand-ui/tokens";
      const paint = (selector: string, styles: string) => {
        for (const node of document.querySelectorAll(selector)) node.className = styles;
      };
      const roomy = ui({ maxWidth: rem(50), padding: tokens.spacing[2] });
      const narrow = ui({ maxWidth: tokens.spacing[64], padding: tokens.spacing[2] });
      paint("#pane", roomy);
      paint("#results", card({ width: "wide", padding: "compact" }).root);
      paint("#photo", card().figure);
      paint("#route", card().figure);
      paint("#results header", card().header);
      paint("#results h1", card().title);
      paint("#results header p", card().description);
      paint("#actions", card().action);
      paint("#actions button, #narrow, #enlarge", button());
      paint("[data-density]", Row({ align: "start", gap: tokens.spacing[2], wrap: "wrap" }));
      const grow = ui({ flex: flex(1, 1, tokens.spacing[36]) });
      paint('[data-density="sm"] input, [data-density="sm"] select', cx(field({ size: "sm" }), grow));
      paint('[data-density="md"] input, [data-density="md"] select', cx(field(), grow));
      paint('[data-density="lg"] input, [data-density="lg"] select', cx(field({ size: "lg" }), grow));
      paint('[data-density="sm"] button', button({ size: "sm" }));
      paint('[data-density="md"] button', button());
      paint('[data-density="lg"] button', button({ size: "lg" }));
      paint("#all-routes", field());
      paint('[role="region"]', scrollArea({ axis: "horizontal" }));
      paint("table", table());
      paint("#metric", stat().root);
      paint("#metric-value", stat().value);
      document.querySelector("#narrow")!.addEventListener("click", () => paint("#pane", narrow));
      const enlarged = ui({ fontSize: pct(200) });
      document.querySelector("#enlarge")!.addEventListener("click", () => paint("html", enlarged));
    `);
    await build({ root, configFile: false, logLevel: "silent", plugins: [spin.vite()] });
    const preview = await serve(root);
    server = preview.server;
    const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
      await page.goto(preview.url);
      const measure = () => page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const card = document.querySelector("#results")!;
        const style = getComputedStyle(card);
        const border = ["Left", "Right", "Top", "Bottom"].map((side) =>
          Number.parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)));
        const root = box("#results");
        const photo = box("#photo");
        const route = box("#route");
        const title = box("#results h1");
        const description = box("#results header p");
        const action = box("#actions button");
        const viewport = document.querySelector('[role="region"]')!;
        return {
          rows: Array.from(document.querySelectorAll("[data-density]"), (row) =>
            Array.from(row.children, (control) => control.getBoundingClientRect().height)),
          routeListHeight: box("#all-routes").height,
          figureGaps: [photo.left - root.left, root.right - photo.right, photo.top - root.top, root.bottom - route.bottom],
          border,
          titleTop: title.top,
          descriptionBottom: description.bottom,
          actionTop: action.top,
          actionRight: action.right,
          innerRight: root.right - border[1]!,
          pageWidth: document.documentElement.scrollWidth,
          tableWidth: viewport.clientWidth,
          tableContent: viewport.scrollWidth,
          rootTextSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
        };
      });
      const desktop = await measure();
      assert.deepEqual(desktop.figureGaps, desktop.border, "figures meet the compact card edges");
      for (const [input, select, button] of desktop.rows) {
        assert.ok(Math.abs(input! - button!) < 0.51, `input ${input}px and button ${button}px align`);
        assert.ok(Math.abs(select! - button!) < 0.51, `select ${select}px and button ${button}px align`);
      }
      assert.ok(desktop.routeListHeight > desktop.rows[1]![1]!, "a three-row select keeps its list height");
      assert.equal(desktop.actionTop, desktop.titleTop, "wide card keeps the title and action together");

      await page.getByRole("button", { name: "Narrow pane" }).click();
      const narrow = await measure();
      assert.ok(narrow.actionTop > narrow.descriptionBottom, "action wraps below the copy in a desktop pane");
      assert.ok(narrow.actionRight <= narrow.innerRight, "wrapped action stays inside the card");

      await page.setViewportSize({ width: 320, height: 900 });
      await page.getByRole("button", { name: "Enlarge text" }).click();
      const mobile = await measure();
      assert.equal(mobile.rootTextSize, desktop.rootTextSize * 2);
      assert.equal(mobile.pageWidth, 320, "the document fits despite genuinely wide content");
      assert.ok(mobile.actionRight <= mobile.innerRight, "the complete action fits with enlarged type");
      assert.ok(mobile.tableContent > mobile.tableWidth, "the table viewport owns the overflow");
      const metric = await page.locator("#metric-value").evaluate((value) => {
        const text = document.createRange();
        text.selectNodeContents(value);
        return {
          lines: text.getClientRects().length,
          fits: text.getBoundingClientRect().right <= value.getBoundingClientRect().right + 1,
          numbers: getComputedStyle(value).fontVariantNumeric,
        };
      });
      assert.ok(metric.lines > 1 && metric.fits, "wide metrics wrap inside the card at 200% text");
      assert.equal(metric.numbers, "tabular-nums");
      const results = page.getByRole("region", { name: "Delivery results" });
      await results.press("ArrowRight");
      await page.waitForFunction(() =>
        document.querySelector('[role="region"]')!.scrollLeft > 0);
    } finally {
      await browser.close();
    }
  } finally {
    server?.close();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

test("shipped Select, Angle Slider, and Steps fit at 320px with enlarged text", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-narrow-components-"));
  let server: Server | undefined;
  try {
    await symlink(new URL("../../../../node_modules/", import.meta.url).pathname, join(root, "node_modules"), "dir");
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "demo", type: "module" }));
    const project = await initProject({
      root, name: "brand", prefix: "demo", language: "minimal", bundler: "vite",
    });
    assert.equal(project.error, null);
    const components = join(root, "spin/components");
    await mkdir(components, { recursive: true });
    const shipped = new URL("../../../runtime/src/", import.meta.url);
    await Promise.all([
      copyFile(new URL("select/examples/basic.spin", shipped), join(components, "basic.spin")),
      copyFile(new URL("select/examples/multiple.spin", shipped), join(components, "multiple.spin")),
      copyFile(new URL("angle-slider/examples/labeled.spin", shipped), join(components, "dial.spin")),
      copyFile(new URL("steps/examples/basic.spin", shipped), join(components, "steps.spin")),
    ]);
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "index.html"), `<!doctype html>
<html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Delivery preferences</title>
<main><demo-basic></demo-basic><demo-multiple></demo-multiple><demo-dial></demo-dial><demo-steps></demo-steps></main>
<script type="module" src="/src/main.ts"></script></html>`);
    await writeFile(join(root, "src/main.ts"), `
      import "brand-ui/styles.css";
      import "brand-ui/components";
      import { pct, ui } from "@spinjs/runtime";
      import { tokens } from "brand-ui/tokens";
      document.documentElement.className = ui({ fontSize: pct(200) });
      document.querySelector("main")!.className = ui({
        display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: tokens.spacing[2],
      });
    `);
    await build({ root, configFile: false, logLevel: "silent", plugins: [spin.vite()] });
    const preview = await serve(root);
    server = preview.server;
    const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      const page = await browser.newPage({ viewport: { width: 320, height: 1000 } });
      page.setDefaultTimeout(5000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(preview.url);
      const basic = page.locator("demo-basic");
      const trigger = basic.getByRole("combobox");
      try {
        await trigger.waitFor();
      } catch {
        assert.fail(`Select did not mount: ${errors.join("\n")}\n${await page.locator("main").innerHTML()}`);
      }
      assert.equal(await trigger.innerText(), "Choose an option");
      await trigger.press("ArrowDown");
      const listbox = basic.getByRole("listbox", { name: "Fruit" });
      await listbox.getByRole("option", { name: "Apple" }).waitFor();
      const fit = await basic.evaluate((host) => {
        const panel = host.querySelector('[role="listbox"]')!;
        const pane = host.getBoundingClientRect();
        const rect = panel.getBoundingClientRect();
        const style = getComputedStyle(panel);
        return {
          border: Number.parseFloat(style.borderTopWidth),
          fontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
          pageWidth: document.documentElement.scrollWidth,
          insidePane: rect.left >= pane.left - 1 && rect.right <= pane.right + 1,
        };
      });
      assert.ok(fit.border > 0 && fit.insidePane, "the themed open list fits in the pane");
      assert.equal(fit.pageWidth, 320);
      assert.equal(fit.fontSize, 32);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.equal(await trigger.innerText(), "Banana");
      await trigger.click();
      const highlighted = listbox.getByRole("option", { name: "Banana", selected: true });
      await highlighted.waitFor();
      const ink = await highlighted.evaluate((el) => ({
        option: getComputedStyle(el).backgroundColor,
        highlight: getComputedStyle(document.body).backgroundColor,
      }));
      assert.equal(ink.option, ink.highlight, "the selected option still shows keyboard highlight");
      await page.keyboard.press("Escape");
      await trigger.press("Tab");
      const clear = basic.getByRole("button", { name: "Clear selection" });
      assert.equal(await clear.evaluate((el) => el === document.activeElement), true);
      await page.keyboard.press("Enter");
      assert.equal(await trigger.innerText(), "Choose an option");
      assert.equal(await trigger.evaluate((el) => el === document.activeElement), true);

      const multiple = page.locator("demo-multiple");
      const technologies = multiple.getByRole("combobox", { name: /Technologies/ });
      await technologies.click();
      await multiple.getByRole("option", { name: "JavaScript" }).click();
      await multiple.getByRole("option", { name: "TypeScript" }).click();
      assert.equal(await technologies.innerText(), "JavaScript, TypeScript");
      await page.keyboard.press("Escape");

      const dial = page.locator("demo-dial");
      await dial.getByRole("slider").press("ArrowRight");
      assert.equal(await dial.getByRole("slider").getAttribute("aria-valuenow"), "122");
      const geometry = await dial.evaluate((host) => {
        const pane = host.getBoundingClientRect();
        const control = host.querySelector('[data-part="control"]')!.getBoundingClientRect();
        const value = host.querySelector('[data-part="value-text"] span')!;
        return {
          text: value.textContent,
          numbers: getComputedStyle(value).fontVariantNumeric,
          width: control.width,
          height: control.height,
          insidePane: control.left >= pane.left - 1 && control.right <= pane.right + 1,
        };
      });
      assert.ok(geometry.width > 0 && geometry.insidePane, "the dial remains reachable within the pane");
      assert.ok(Math.abs(geometry.width - geometry.height) < 1, "the dial stays circular");
      assert.equal(geometry.text, "122°");
      assert.equal(geometry.numbers, "tabular-nums");

      const steps = page.locator("demo-steps");
      const review = steps.getByRole("tab", { name: "Review" });
      await review.click();
      assert.equal(await review.getAttribute("aria-selected"), "true");
      assert.equal(await steps.getByText("Step 4 of 4").innerText(), "Step 4 of 4");
      const stepLayout = await steps.getByRole("tablist").evaluate((list) => {
        const pane = list.getBoundingClientRect();
        const tabs = [...list.querySelectorAll('[role="tab"]')].map((item) =>
          item.getBoundingClientRect()
        );
        return {
          rows: new Set(tabs.map((tab) => Math.round(tab.top))).size,
          paintedInside: tabs.every((tab) =>
            tab.width > 0 && tab.height > 0 && tab.left >= pane.left - 1 && tab.right <= pane.right + 1
          ),
        };
      });
      assert.ok(stepLayout.rows > 1 && stepLayout.paintedInside, "steps wrap without losing any control");
    } finally {
      await browser.close();
    }
  } finally {
    server?.close();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

test("a page importing two primitives ships less JS than one importing all of them", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-primitives-shake-"));
  try {
    await symlink(join(REPO_ROOT, "node_modules"), join(root, "node_modules"), "dir");
    const made = await initProject({ root, name: "brand", language: "minimal", bundler: "rollup" });
    assert.equal(made.error, null, made.error ?? "");
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "build.ts"), ROLLUP_BUILD);
    const buildJs = async (main: string): Promise<string> => {
      await writeFile(join(root, "src", "main.ts"), main);
      const proc = Bun.spawn([process.execPath, "build.ts"], { cwd: root, stdout: "pipe", stderr: "pipe" });
      const [exit, stdout, stderr] = await Promise.all([
        proc.exited,
        new Response(proc.stdout).text(),
        new Response(proc.stderr).text(),
      ]);
      assert.equal(exit, 0, stdout + stderr);
      return await readFile(join(root, "dist", "main.js"), "utf8");
    };

    const used = ["button", "card"] as const;
    const small = await buildJs([
      'import "brand-ui/styles.css";',
      `import { ${used.join(", ")} } from "brand-ui/primitives";`,
      'document.getElementById("host")!.className = `${card({})} ${button({ tone: "primary" })}`;',
      "",
    ].join("\n"));
    for (const name of used) assert.ok(small.includes(name), `small build ships ${name}`);

    const unused = PRIMITIVES.find((row) => !(used as readonly string[]).includes(row.name))!;
    const calls = PRIMITIVES.map((row) => `void ${row.exportName}({});`).join("\n");
    const all = await buildJs([
      'import "brand-ui/styles.css";',
      `import { ${PRIMITIVES.map((row) => row.exportName).join(", ")} } from "brand-ui/primitives";`,
      calls,
      'document.getElementById("host")!.textContent = "all";',
      "",
    ].join("\n"));
    assert.ok(all.includes(unused.name), `all-primitives build ships ${unused.name}`);
    // Two of the shipped definitions are used; the rest must not ride along.
    assert.ok(
      small.length * 2 < all.length,
      `two-primitive JS (${small.length} B) is less than half the all-primitives JS (${all.length} B)`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);


