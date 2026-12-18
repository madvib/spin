import { test } from "bun:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { build } from "vite";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");
const fixtureDir = resolve(import.meta.dir, "../../../server/tests/fixtures/fontsource");

const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const CYRILLIC = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";

interface FixtureSpec {
  readonly family: string;
  readonly id: string;
  readonly release: string;
  readonly subset: string;
  readonly file: string;
  readonly fixture: string;
  readonly weight: string;
  readonly style: string;
  readonly axes?: readonly string[];
  readonly unicodeRange: string;
}

const SPECS = {
  spaceGrotesk: {
    family: "Space Grotesk",
    id: "space-grotesk",
    release: "5.3.1",
    subset: "latin",
    file: "latin-wght-normal.woff2",
    fixture: "space-grotesk-latin-wght-normal.woff2",
    weight: "300 700",
    style: "normal",
    axes: ["wght"],
    unicodeRange: LATIN,
  },
  chakra400: {
    family: "Chakra Petch",
    id: "chakra-petch",
    release: "5.3.1",
    subset: "latin",
    file: "latin-400-normal.woff2",
    fixture: "chakra-petch-latin-400-normal.woff2",
    weight: "400",
    style: "normal",
    unicodeRange: LATIN,
  },
  chakra700: {
    family: "Chakra Petch",
    id: "chakra-petch",
    release: "5.3.1",
    subset: "latin",
    file: "latin-700-normal.woff2",
    fixture: "chakra-petch-latin-700-normal.woff2",
    weight: "700",
    style: "normal",
    unicodeRange: LATIN,
  },
  frauncesNormal: {
    family: "Fraunces",
    id: "fraunces",
    release: "5.3.2",
    subset: "latin",
    file: "latin-wght-normal.woff2",
    fixture: "fraunces-latin-wght-normal.woff2",
    weight: "300 900",
    style: "normal",
    axes: ["wght"],
    unicodeRange: LATIN,
  },
  frauncesItalic: {
    family: "Fraunces",
    id: "fraunces",
    release: "5.3.2",
    subset: "latin",
    file: "latin-wght-italic.woff2",
    fixture: "fraunces-latin-wght-italic.woff2",
    weight: "300 900",
    style: "italic",
    axes: ["wght"],
    unicodeRange: LATIN,
  },
  jetbrainsLatin: {
    family: "JetBrains Mono",
    id: "jetbrains-mono",
    release: "5.3.1",
    subset: "latin",
    file: "latin-wght-normal.woff2",
    fixture: "jetbrains-mono-latin-wght-normal.woff2",
    weight: "100 800",
    style: "normal",
    axes: ["wght"],
    unicodeRange: LATIN,
  },
  jetbrainsCyrillic: {
    family: "JetBrains Mono",
    id: "jetbrains-mono",
    release: "5.3.1",
    subset: "cyrillic",
    file: "cyrillic-wght-normal.woff2",
    fixture: "jetbrains-mono-cyrillic-wght-normal.woff2",
    weight: "100 800",
    style: "normal",
    axes: ["wght"],
    unicodeRange: CYRILLIC,
  },
} satisfies Record<string, FixtureSpec>;

interface ResolvedFixture extends FixtureSpec {
  readonly bytes: Uint8Array;
  readonly integrity: string;
  readonly digest: string;
  readonly urlPath: string;
}

async function loadFixtures(): Promise<Record<keyof typeof SPECS, ResolvedFixture>> {
  const out = {} as Record<keyof typeof SPECS, ResolvedFixture>;
  for (const key of Object.keys(SPECS) as (keyof typeof SPECS)[]) {
    const spec: FixtureSpec = SPECS[key];
    const bytes = new Uint8Array(await readFile(join(fixtureDir, spec.fixture)));
    const integrity = `sha256-${createHash("sha256").update(bytes).digest("base64")}`;
    const digest = createHash("sha256").update(bytes).digest("hex");
    const idPart = spec.axes === undefined ? spec.id : `${spec.id}:vf`;
    out[key] = {
      ...spec,
      bytes,
      integrity,
      digest,
      urlPath: `/fontsource/${idPart}@${spec.release}/${spec.file}`,
    };
  }
  return out;
}

type Fixtures = Awaited<ReturnType<typeof loadFixtures>>;

function startProvider(fixtures: Fixtures): {
  baseUrl: string;
  requests: string[];
  stop: () => void;
} {
  const byPath = new Map(Object.values(fixtures).map((fixture) => [fixture.urlPath, fixture]));
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      requests.push(pathname);
      const fixture = byPath.get(pathname);
      if (fixture === undefined) return new Response("missing", { status: 404 });
      return new Response(fixture.bytes as unknown as BodyInit, {
        headers: { "content-type": "font/woff2" },
      });
    },
  });
  return {
    baseUrl: `http://127.0.0.1:${server.port}/fontsource`,
    requests,
    stop: () => server.stop(true),
  };
}

function managed(
  fixture: ResolvedFixture,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    family: fixture.family,
    weight: fixture.weight,
    style: fixture.style,
    display: "swap",
    unicodeRange: fixture.unicodeRange,
    source: {
      provider: "fontsource",
      id: fixture.id,
      release: fixture.release,
      subset: fixture.subset,
      ...(fixture.axes === undefined ? {} : { axes: [...fixture.axes] }),
      file: fixture.file,
      integrity: fixture.integrity,
      license: {
        spdx: "OFL-1.1",
        source: `https://api.fontsource.org/v1/fonts/${fixture.id}`,
      },
    },
    ...overrides,
  };
}

function customTheme(
  sans: string,
  mono: string,
  fonts: readonly Record<string, unknown>[],
): ThemeDocument {
  const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
  const font = doc["font"] as Record<string, Record<string, Record<string, unknown>>>;
  font["family"]!["sans"]!["$value"] = sans;
  font["family"]!["heading"]!["$value"] = "{font.family.sans}";
  font["family"]!["body"]!["$value"] = "{font.family.sans}";
  font["family"]!["mono"]!["$value"] = mono;
  doc["$extensions"] = { spin: { fonts } };
  return doc as unknown as ThemeDocument;
}

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};

async function makeApp(
  html: string,
  main: string,
): Promise<{ root: string; cacheDir: string }> {
  const root = await mkdtemp(join(tmpdir(), "spin-font-cases-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-cases-cache-"));
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "font-cases", type: "module" }));
  await mkdir(join(root, "src"), { recursive: true });
  await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  await writeFile(join(root, "index.html"), html);
  await writeFile(join(root, "src/main.ts"), main);
  return { root, cacheDir };
}

async function buildThemes(
  root: string,
  themes: Record<string, ThemeDocument>,
): Promise<void> {
  await writeFile(
    join(root, "spin.ts"),
    `export default { themes: ${JSON.stringify(themes)} };\n`,
  );
  await build({
    root,
    configFile: false,
    logLevel: "silent",
    base: "/app/",
    plugins: [spin.vite({ studio: false })],
    build: { outDir: "dist", emptyOutDir: true },
  });
}

async function serveDist(root: string): Promise<{
  origin: string;
  stop: () => void;
}> {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const pathname = new URL(request.url).pathname;
      if (!pathname.startsWith("/app/")) return new Response("not found", { status: 404 });
      const rel = pathname.slice("/app/".length) || "index.html";
      const file = Bun.file(join(root, "dist", rel));
      if (!(await file.exists())) return new Response("not found", { status: 404 });
      return new Response(file, {
        headers: { "content-type": contentTypes[extname(rel)] ?? "application/octet-stream" },
      });
    },
  });
  return { origin: `http://127.0.0.1:${server.port}`, stop: () => server.stop(true) };
}

async function emittedFontFiles(root: string): Promise<string[]> {
  return (await readdir(join(root, "dist", "spin-fonts"))).sort();
}

async function withProvider<T>(
  run: (fixtures: Fixtures, provider: ReturnType<typeof startProvider>) => Promise<T>,
): Promise<T> {
  const fixtures = await loadFixtures();
  const provider = startProvider(fixtures);
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  process.env["SPIN_FONT_PROVIDER_URL"] = provider.baseUrl;
  try {
    return await run(fixtures, provider);
  } finally {
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    provider.stop();
  }
}

async function withEnv<T>(
  cacheDir: string,
  run: () => Promise<T>,
): Promise<T> {
  const prior = process.env["SPIN_FONT_CACHE"];
  process.env["SPIN_FONT_CACHE"] = cacheDir;
  try {
    return await run();
  } finally {
    if (prior === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = prior;
  }
}

async function platformFamily(page: import("playwright-core").Page, selector: string): Promise<string[]> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const documentNode = await cdp.send("DOM.getDocument", { depth: 1 });
  const { nodeId } = await cdp.send("DOM.querySelector", {
    nodeId: documentNode.root.nodeId,
    selector,
  });
  const result = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  return result.fonts.map((font) => `${font.familyName}:${font.isCustomFont}`);
}

test("two switchable brands emit and request only their reachable faces", async () => {
  await withProvider(async (fixtures) => {
    const alpha = customTheme("Space Grotesk, sans-serif", "ui-monospace, monospace", [
      managed(fixtures.spaceGrotesk),
    ]);
    const beta = customTheme("Chakra Petch, sans-serif", "ui-monospace, monospace", [
      managed(fixtures.chakra400),
      managed(fixtures.chakra700),
    ]);
    const { root, cacheDir } = await makeApp(
      '<!doctype html><html lang="en" data-theme="alpha"><body><h1 id="title">Switchable</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
      'import "alpha-ui/styles.css";\n',
    );
    let appServer: { origin: string; stop: () => void } | undefined;
    const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      await withEnv(cacheDir, async () => {
        await buildThemes(root, { alpha, beta });
        assert.deepEqual(await emittedFontFiles(root), [
          `${fixtures.chakra400.digest}.woff2`,
          `${fixtures.spaceGrotesk.digest}.woff2`,
        ].sort());
        const served = await serveDist(root);
        appServer = served;
        const context = await browser.newContext();
        const page = await context.newPage();
        const requested: string[] = [];
        page.on("response", (response) => {
          if (response.url().includes("spin-fonts")) requested.push(response.url());
        });
        await page.goto(`${served.origin}/app/`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => document.fonts.check('400 24px "Space Grotesk"'));
        assert.deepEqual(
          (await platformFamily(page, "#title")).map((entry) => entry.split(":")[0]!.startsWith("Space Grotesk") && entry.endsWith(":true")),
          [true],
        );

        await page.evaluate(() => {
          document.documentElement.dataset.theme = "beta";
        });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => document.fonts.check('400 24px "Chakra Petch"'));
        assert.deepEqual(
          (await platformFamily(page, "#title")).map((entry) => entry.split(":")[0]!.startsWith("Chakra Petch") && entry.endsWith(":true")),
          [true],
        );
        assert.deepEqual(requested.sort(), [
          `${served.origin}/app/spin-fonts/${fixtures.chakra400.digest}.woff2`,
          `${served.origin}/app/spin-fonts/${fixtures.spaceGrotesk.digest}.woff2`,
        ].sort(), JSON.stringify(requested));
      });
    } finally {
      await browser.close();
      appServer?.stop();
      await rm(root, { recursive: true, force: true });
      await rm(cacheDir, { recursive: true, force: true });
    }
  });
}, 180_000);

test("adding italic usage and Cyrillic text changes the emitted and requested files", async () => {
  await withProvider(async (fixtures) => {
    const faces = [
      managed(fixtures.frauncesNormal),
      managed(fixtures.frauncesItalic),
      managed(fixtures.jetbrainsLatin),
      managed(fixtures.jetbrainsCyrillic),
    ];
    const theme = customTheme("Fraunces, serif", "JetBrains Mono, monospace", faces);
    const baseMain = [
      'import "text-ui/styles.css";',
      'import { ui } from "@spinjs/spinnaret/runtime";',
      'document.getElementById("normal")!.className = ui({ textStyle: "body" });',
      'document.getElementById("code")!.className = ui({ textStyle: "code" });',
      "",
    ].join("\n");
    const { root, cacheDir } = await makeApp(
      '<!doctype html><html lang="en"><body><p id="normal">Statistics</p><p id="code">Hello</p><script type="module" src="/src/main.ts"></script></body></html>\n',
      baseMain,
    );
    let appServer: { origin: string; stop: () => void } | undefined;
    const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    try {
      await withEnv(cacheDir, async () => {
        await buildThemes(root, { text: theme });
        assert.deepEqual(await emittedFontFiles(root), [
          `${fixtures.frauncesNormal.digest}.woff2`,
          `${fixtures.jetbrainsCyrillic.digest}.woff2`,
          `${fixtures.jetbrainsLatin.digest}.woff2`,
        ].sort());
        let served = await serveDist(root);
        appServer = served;
        let context = await browser.newContext();
        let page = await context.newPage();
        let requested: string[] = [];
        page.on("response", (response) => {
          if (response.url().includes("spin-fonts")) requested.push(response.url());
        });
        await page.goto(`${served.origin}/app/`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => document.fonts.check('400 24px "Fraunces"'));
        assert.deepEqual(requested.sort(), [
          `${served.origin}/app/spin-fonts/${fixtures.frauncesNormal.digest}.woff2`,
          `${served.origin}/app/spin-fonts/${fixtures.jetbrainsLatin.digest}.woff2`,
        ]);
        await context.close();
        served.stop();

        await writeFile(
          join(root, "src/main.ts"),
          [
            'import "text-ui/styles.css";',
            'import { ui } from "@spinjs/spinnaret/runtime";',
            'document.getElementById("normal")!.className = ui({ textStyle: "body" });',
            'document.getElementById("italic")!.className = ui({ textStyle: "body", fontStyle: "italic" });',
            'document.getElementById("code")!.className = ui({ textStyle: "code" });',
            "",
          ].join("\n"),
        );
        await writeFile(
          join(root, "index.html"),
          '<!doctype html><html lang="en"><body><p id="normal">Statistics</p><p id="italic">Statistics</p><p id="code">Привет</p><script type="module" src="/src/main.ts"></script></body></html>\n',
        );
        await buildThemes(root, { text: theme });
        assert.deepEqual(await emittedFontFiles(root), [
          `${fixtures.frauncesItalic.digest}.woff2`,
          `${fixtures.frauncesNormal.digest}.woff2`,
          `${fixtures.jetbrainsCyrillic.digest}.woff2`,
          `${fixtures.jetbrainsLatin.digest}.woff2`,
        ].sort());
        served = await serveDist(root);
        appServer = served;
        context = await browser.newContext();
        page = await context.newPage();
        requested = [];
        page.on("response", (response) => {
          if (response.url().includes("spin-fonts")) requested.push(response.url());
        });
        await page.goto(`${served.origin}/app/`);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => document.fonts.check('italic 400 24px "Fraunces"'));
        await page.waitForFunction(() =>
          [...document.fonts].some(
            (face) =>
              face.family === "JetBrains Mono" &&
              face.status === "loaded" &&
              face.unicodeRange.includes("400-45F"),
          )
        );
        assert.deepEqual(
          (await platformFamily(page, "#italic")).map((entry) => entry.split(":")[0]!.startsWith("Fraunces")),
          [true],
        );
        assert.deepEqual(
          (await platformFamily(page, "#code")).map((entry) => entry.split(":")[0]!.startsWith("JetBrains Mono")),
          [true],
        );
        assert.deepEqual(requested.sort(), [
          `${served.origin}/app/spin-fonts/${fixtures.frauncesItalic.digest}.woff2`,
          `${served.origin}/app/spin-fonts/${fixtures.frauncesNormal.digest}.woff2`,
          `${served.origin}/app/spin-fonts/${fixtures.jetbrainsCyrillic.digest}.woff2`,
        ].sort(), JSON.stringify(requested));
        await context.close();
      });
    } finally {
      await browser.close();
      appServer?.stop();
      await rm(root, { recursive: true, force: true });
      await rm(cacheDir, { recursive: true, force: true });
    }
  });
}, 180_000);

test("static weights enter the build only when a style spends that weight", async () => {
  await withProvider(async (fixtures) => {
    const theme = customTheme("Chakra Petch, sans-serif", "ui-monospace, monospace", [
      managed(fixtures.chakra400),
      managed(fixtures.chakra700),
    ]);
    const style = (theme["font"] as Record<string, Record<string, Record<string, unknown>>>)["style"]!;
    style["display"]!["$value"] = {
      ...(style["display"]!["$value"] as object),
      family: "{font.family.sans}",
      weight: "700",
    };
    const { root, cacheDir } = await makeApp(
      '<!doctype html><html lang="en"><body><p id="body">Regular</p><script type="module" src="/src/main.ts"></script></body></html>\n',
      'import "chakra-ui/styles.css";\n',
    );
    let appServer: { origin: string; stop: () => void } | undefined;
    try {
      await withEnv(cacheDir, async () => {
        await buildThemes(root, { chakra: theme });
        assert.deepEqual(await emittedFontFiles(root), [`${fixtures.chakra400.digest}.woff2`]);

        await writeFile(
          join(root, "src/main.ts"),
          [
            'import "chakra-ui/styles.css";',
            'import { ui } from "@spinjs/spinnaret/runtime";',
            'document.getElementById("display")!.className = ui({ textStyle: "display" });',
            "",
          ].join("\n"),
        );
        await writeFile(
          join(root, "index.html"),
          '<!doctype html><html lang="en"><body><p id="body">Regular</p><h1 id="display">Bold</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
        );
        await buildThemes(root, { chakra: theme });
        assert.deepEqual(await emittedFontFiles(root), [
          `${fixtures.chakra400.digest}.woff2`,
          `${fixtures.chakra700.digest}.woff2`,
        ].sort());
        const served = await serveDist(root);
        appServer = served;
        const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
        try {
          const page = await browser.newPage();
          const requested: string[] = [];
          page.on("response", (response) => {
            if (response.url().includes("spin-fonts")) requested.push(response.url());
          });
          await page.goto(`${served.origin}/app/`);
          await page.evaluate(() => document.fonts.ready);
          await page.waitForFunction(() => document.fonts.check('400 24px "Chakra Petch"'));
          await page.waitForFunction(() => document.fonts.check('700 24px "Chakra Petch"'));
          assert.deepEqual(requested.sort(), [
            `${served.origin}/app/spin-fonts/${fixtures.chakra400.digest}.woff2`,
            `${served.origin}/app/spin-fonts/${fixtures.chakra700.digest}.woff2`,
          ].sort(), JSON.stringify(requested));
        } finally {
          await browser.close();
        }
      });
    } finally {
      appServer?.stop();
      await rm(root, { recursive: true, force: true });
      await rm(cacheDir, { recursive: true, force: true });
    }
  });
}, 180_000);
