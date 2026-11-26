import { test } from "bun:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { chromium } from "playwright-core";
import { build } from "vite";
import { PRIMITIVE_SHEETS, transformSheetToClassMode } from "@spinjs/preset";
import { copyProjectPrimitive, initProject } from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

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
      'import "../spin/styles.css";\n',
      "utf8",
    );
    await writeFile(
      join(root, "index.html"),
      [
        '<!doctype html><html><head><meta charset="utf-8">',
        '<script type="module" src="/src/main.ts"></script></head><body>',
        '<div id="host" class="relative h-64 w-64">',
        '<div id="negative-x" class="absolute left-0 top-0 h-16 w-16 -translate-x-full"></div>',
        '<div id="half-y" class="absolute left-0 top-0 h-16 w-16 translate-y-1/2"></div>',
        '<div id="composed" class="absolute left-0 top-0 h-16 w-16 translate-x-4 -translate-y-4"></div>',
        '<div id="parent" class="absolute left-0 top-0 h-16 w-16 translate-x-4">',
        '<div id="child" class="h-4 w-4 translate-y-4"></div>',
        "</div>",
        '<div id="plain-y" class="translate-y-4"></div>',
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

test("ARIA part references reconcile when internal labels mount and unmount in Chromium", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-aria-vite-"));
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
        'import "../spin/styles.css";',
        'import { bindSpread, define, effect, signal } from "@spinjs/components/runtime";',
        'const phase = signal("label");',
        "(window as unknown as { setAriaPhase: (next: string) => void }).setAriaPhase = (next) => phase(next);",
        'define("aria-probe", {',
        "  build({ el }) {",
        '    const button = document.createElement("button");',
        '    button.setAttribute("data-scope", "select");',
        "    bindSpread(button, () => {",
        "      phase();",
        "      return {",
        '        "aria-labelledby": "select:s1:label select:s1:value external-heading",',
        '        "aria-describedby": "select:s1:description external-help",',
        "      };",
        "    });",
        '    const label = document.createElement("span");',
        '    label.id = "select:s1:label";',
        '    const value = document.createElement("span");',
        '    value.id = "select:s1:value";',
        '    const description = document.createElement("span");',
        '    description.id = "select:s1:description";',
        "    button.append(label, value);",
        "    el.append(button);",
        "    effect(() => {",
        "      const current = phase();",
        '      if (current === "external") {',
        "        label.remove();",
        "        value.remove();",
        "        description.remove();",
        "      } else {",
        "        button.append(label, value);",
        '        if (current === "label-description") button.append(description);',
        "        else description.remove();",
        "      }",
        "    });",
        "  },",
        "});",
        'document.body.append(document.createElement("aria-probe"));',
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(root, "index.html"),
      [
        '<!doctype html><html><head><meta charset="utf-8">',
        '<script type="module" src="/src/main.ts"></script></head><body>',
        '<h2 id="external-heading">External heading</h2>',
        '<p id="external-help">External help</p>',
        "<aria-probe></aria-probe>",
        "</body></html>\n",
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
      await page.waitForSelector("aria-probe button");
      const readRefs = () =>
        page.evaluate(() => {
          const button = document.querySelector("aria-probe button")!;
          return {
            labelledBy: button.getAttribute("aria-labelledby"),
            describedBy: button.getAttribute("aria-describedby"),
          };
        });
      assert.deepEqual(await readRefs(), {
        labelledBy: "select:s1:label select:s1:value external-heading",
        describedBy: "external-help",
      });

      await page.evaluate(() => {
        (
          window as unknown as { setAriaPhase: (next: string) => void }
        ).setAriaPhase("label-description");
      });
      await page.waitForFunction(() =>
        document
          .querySelector("aria-probe button")
          ?.getAttribute("aria-describedby")
          ?.includes("select:s1:description"),
      );
      assert.deepEqual(await readRefs(), {
        labelledBy: "select:s1:label select:s1:value external-heading",
        describedBy: "select:s1:description external-help",
      });

      await page.evaluate(() => {
        (
          window as unknown as { setAriaPhase: (next: string) => void }
        ).setAriaPhase("external");
      });
      await page.waitForFunction(
        () =>
          document
            .querySelector("aria-probe button")
            ?.getAttribute("aria-labelledby") === "external-heading",
      );
      assert.deepEqual(await readRefs(), {
        labelledBy: "external-heading",
        describedBy: "external-help",
      });
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

test("a project primitive styles real markup through Vite and the utilities layer wins", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-primitives-vite-"));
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
    const styles = await readFile(join(root, "spin", "styles.css"), "utf8");
    assert(
      styles.includes('@import "@spinjs/dev/utilities.css";'),
      "init writes the full manifest",
    );

    const copied = await copyProjectPrimitive(
      root,
      "button",
      PRIMITIVE_SHEETS.button!.css,
      Object.keys(PRIMITIVE_SHEETS),
      "0.3.0",
      { themesDir: "spin", toClassMode: transformSheetToClassMode },
    );
    assert.equal(copied.file, "spin/primitives/button.css");
    await writeFile(
      join(root, copied.file),
      "button {\n  @apply bg-accent text-on-accent;\n  margin-top: 0;\n}\n",
      "utf8",
    );
    await writeFile(
      join(root, "src", "main.ts"),
      'import "../spin/styles.css";\n',
      "utf8",
    );
    await writeFile(
      join(root, "index.html"),
      [
        '<!doctype html><html><head><meta charset="utf-8">',
        '<script type="module" src="/src/main.ts"></script></head><body>',
        '<button>Ship</button><button class="mt-4">Spaced</button>',
        '<div id="layout-probe" style="display:flex;flex-direction:column;align-items:center;width:480px;">',
        "<fieldset>",
        '<legend><i class="i-lucide-lock"></i>Locked</legend>',
        '<label><span>Service</span><input type="text" value="api"></label>',
        '<button class="primary" type="button">Save</button>',
        '<badge class="badge-primary">Admin</badge>',
        "<hr>",
        '<input type="range" min="0" max="100" value="50">',
        "</fieldset></div>",
        "</body></html>\n",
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
      await page.waitForSelector("button");
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector("#layout-probe fieldset")!)
            .display === "flex",
      );

      const computed = await page.evaluate(() => {
        const [plain, spaced] = Array.from(document.querySelectorAll("button"));
        const probe = document.createElement("div");
        document.body.append(probe);
        probe.style.backgroundColor = "var(--color-accent)";
        const accent = getComputedStyle(probe).backgroundColor;
        probe.style.marginTop = "var(--spacing-4)";
        const spacing = getComputedStyle(probe).marginTop;
        probe.remove();

        const host = document.getElementById("layout-probe")!;
        const fieldset = host.querySelector("fieldset")!;
        const label = host.querySelector("label")!;
        const save = host.querySelector("button.primary")!;
        const badge = host.querySelector("badge")!;
        const rule = host.querySelector("hr")!;
        const range = host.querySelector('input[type="range"]')!;
        const box = (element: Element) => element.getBoundingClientRect();

        return {
          background: getComputedStyle(plain!).backgroundColor,
          plainMargin: getComputedStyle(plain!).marginTop,
          spacedMargin: getComputedStyle(spaced!).marginTop,
          accent,
          spacing,
          geometry: {
            fieldsetWidth: box(fieldset).width,
            badgeWidth: box(badge).width,
            labelToButton: box(save).top - box(label).bottom,
            buttonToBadge: box(badge).top - box(save).bottom,
            hrWidth: box(rule).width,
            rangeWidth: box(range).width,
          },
        };
      });

      assert.equal(
        computed.background,
        computed.accent,
        "the custom sheet spends --color-accent",
      );
      assert.equal(
        computed.plainMargin,
        "0px",
        "the primitive's own margin applies",
      );
      assert.equal(
        computed.spacedMargin,
        computed.spacing,
        "the utilities layer overrides the primitives layer",
      );

      const { geometry } = computed;
      assert(
        geometry.badgeWidth < geometry.fieldsetWidth * 0.5,
        "badge stays content-sized instead of stretching across the fieldset",
      );
      assert(
        geometry.labelToButton > 0,
        "the fieldset leaves a gap below the label",
      );
      assert(
        geometry.buttonToBadge > 0,
        "the fieldset leaves a gap below the button",
      );
      assert(
        geometry.hrWidth > 100,
        "hr keeps its width inside the flex-centred fieldset",
      );
      assert(
        geometry.rangeWidth > 100,
        "range keeps its width inside the flex-centred fieldset",
      );
    } finally {
      await browser.close();
    }

    await writeFile(
      join(root, "src", "hack.css"),
      ".hack { color: red; }\n",
      "utf8",
    );
    await writeFile(
      join(root, "src", "hack-main.ts"),
      'import "./hack.css";\n',
      "utf8",
    );
    await writeFile(
      join(root, "hack.html"),
      '<!doctype html><html><body><script type="module" src="/src/hack-main.ts"></script></body></html>\n',
      "utf8",
    );
    await assert.rejects(
      build({
        root,
        configFile: false,
        logLevel: "silent",
        plugins: [spin.vite()],
        build: {
          outDir: "dist-hack",
          emptyOutDir: true,
          rollupOptions: { input: join(root, "hack.html") },
        },
      }),
      /raw CSS file "src\/hack\.css" cannot be imported directly/,
    );
  } finally {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
