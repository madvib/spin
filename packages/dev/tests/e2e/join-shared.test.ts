import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { test } from "bun:test";
import { chromium } from "playwright-core";
import { build } from "vite";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { clearIntegrationCache, detectProject } from "@spinjs/server/project";
import { run } from "../../src/cli/main.ts";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");
const fixturesDir = resolve(import.meta.dir, "../../../server/tests/fixtures/fontsource");
const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};

async function runCommand(cwd: string, argv: string[]): Promise<string> {
  const child = Bun.spawn(argv, { cwd, stdout: "pipe", stderr: "pipe" });
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  assert.equal(exit, 0, `${argv.join(" ")}\n${stdout}${stderr}`);
  return stdout;
}

interface FaceFixture {
  readonly family: string;
  readonly id: string;
  readonly release: string;
  readonly subset: string;
  readonly file: string;
  readonly weight: string;
  readonly axes?: readonly string[];
  readonly fixture: string;
  readonly bytes: Uint8Array;
  readonly integrity: string;
  readonly digest: string;
  readonly urlPath: string;
}

async function loadFace(spec: {
  family: string;
  id: string;
  release: string;
  subset: string;
  file: string;
  weight: string;
  axes?: readonly string[];
  fixture: string;
}): Promise<FaceFixture> {
  const bytes = new Uint8Array(await readFile(join(fixturesDir, spec.fixture)));
  const integrity = `sha256-${createHash("sha256").update(bytes).digest("base64")}`;
  const digest = createHash("sha256").update(bytes).digest("hex");
  const idPart = spec.axes === undefined ? spec.id : `${spec.id}:vf`;
  return {
    ...spec,
    bytes,
    integrity,
    digest,
    urlPath: `/fontsource/${idPart}@${spec.release}/${spec.file}`,
  };
}

function managed(face: FaceFixture): Record<string, unknown> {
  return {
    family: face.family,
    weight: face.weight,
    style: "normal",
    display: "swap",
    unicodeRange: LATIN,
    source: {
      provider: "fontsource",
      id: face.id,
      release: face.release,
      subset: face.subset,
      ...(face.axes === undefined ? {} : { axes: [...face.axes] }),
      file: face.file,
      integrity: face.integrity,
      license: {
        spdx: "OFL-1.1",
        source: `https://api.fontsource.org/v1/fonts/${face.id}`,
      },
    },
  };
}

function brandDocument(
  stack: string,
  face: FaceFixture,
  primary: string,
): ThemeDocument {
  const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
  const font = doc["font"] as Record<string, Record<string, Record<string, unknown>>>;
  font["family"]!["sans"]!["$value"] = stack;
  font["family"]!["heading"]!["$value"] = "{font.family.sans}";
  font["family"]!["body"]!["$value"] = "{font.family.sans}";
  const color = doc["color"] as Record<string, Record<string, unknown>>;
  color["primary"]!["$value"] = primary;
  doc["$extensions"] = { spin: { fonts: [managed(face)] } };
  return doc as unknown as ThemeDocument;
}

async function packageFixture(
  workspace: string,
  spaceGrotesk: FaceFixture,
  chakra: FaceFixture,
): Promise<string> {
  const pkg = join(workspace, "packages/orbit");
  await mkdir(join(pkg, "spin/amber"), { recursive: true });
  await mkdir(join(pkg, "spin/zebra"), { recursive: true });
  await mkdir(join(pkg, "spin/components/notice"), { recursive: true });
  await writeFile(
    join(pkg, "package.json"),
    JSON.stringify({
      name: "@acme/orbit",
      version: "0.1.0",
      type: "module",
      exports: {
        ".": { types: "./index.d.ts", default: "./index.js" },
        "./styles.css": "./spin/styles.css",
      },
    }),
  );
  await writeFile(
    join(pkg, "spin/amber/tokens.json"),
    JSON.stringify(brandDocument('"Space Grotesk", sans-serif', spaceGrotesk, "#0f766e")),
  );
  await writeFile(
    join(pkg, "spin/zebra/tokens.json"),
    JSON.stringify(brandDocument('"Chakra Petch", sans-serif', chakra, "#7c3aed")),
  );
  await writeFile(join(pkg, "spin/styles.css"), "/* joined package styles */\n");
  await writeFile(join(pkg, "spin/components/notice/note.spin"), "<p>Joined note</p>\n");
  for (const [manifest, javascript] of [
    ["spin/manifest.gen.ts", false],
    ["spin/manifest.gen.js", true],
  ] as const) {
    const suffix = javascript ? "" : " as const";
    await writeFile(
      join(pkg, manifest),
      `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens }${suffix},
  specifierPrefix: "@acme/orbit",
  stylesFile: "./styles.css",
  componentsDirs: ["./components"]${suffix},
}${suffix};
`,
    );
  }
  await writeFile(
    join(pkg, "spin/index.ts"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(
    join(pkg, "index.js"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./spin/manifest.gen.js";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
  );
  await writeFile(join(pkg, "index.d.ts"), "export default {} as never;\n");
  return pkg;
}

async function writeConsumer(root: string): Promise<void> {
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ name: "joined-consumer", private: true, type: "module" }),
  );
  await writeFile(
    join(root, "spin.ts"),
    `import designSystem from "@acme/orbit";

export default designSystem({
  brand: "zebra",
  utilities: ["layout", "spacing"],
  include: ["src/**"],
});
`,
  );
  await writeFile(
    join(root, "src/main.ts"),
    `import "@acme/orbit/styles.css";
import "@acme/orbit/components";
import { ui } from "@spinjs/spin";
import { tokens } from "@acme/orbit/tokens";

document.getElementById("body")!.className = ui({ textStyle: "body" });
document.getElementById("accent")!.className = ui({ backgroundColor: tokens.color.primary });
`,
  );
  await writeFile(
    join(root, "index.html"),
    `<!doctype html>
<html lang="en"><body>
<p id="body">Joined body</p><div id="accent">Accent</div><nebula-notice-note></nebula-notice-note>
<script type="module" src="/src/main.ts"></script>
</body></html>`,
  );
}

async function platformFonts(page: import("playwright-core").Page, selector: string): Promise<string[]> {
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

interface BuildCheck {
  readonly fontFiles: string[];
  readonly platform: string[];
  readonly fontPaths: string[];
  readonly accent: string;
  readonly note: string;
}

async function buildAndRender(
  root: string,
  face: FaceFixture,
  cacheDir: string,
  provider: { online: boolean; requests: string[] },
): Promise<BuildCheck> {
  const buildOnce = async (): Promise<void> => {
    const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
    const priorCache = process.env["SPIN_FONT_CACHE"];
    process.env["SPIN_FONT_PROVIDER_URL"] = providerBaseUrl!;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    try {
      await build({
        root,
        configFile: false,
        logLevel: "silent",
        base: "/app/",
        plugins: [spin.vite({ studio: false })],
        build: { outDir: "dist", emptyOutDir: true },
      });
    } finally {
      if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
      else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
      if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
      else process.env["SPIN_FONT_CACHE"] = priorCache;
    }
  };
  provider.online = true;
  await buildOnce();
  const coldRequests = provider.requests.length;
  assert.ok(coldRequests > 0, "the cold build reaches the provider");
  const fontFiles = (await readdir(join(root, "dist", "spin-fonts"))).sort();
  assert.deepEqual(fontFiles, [`${face.digest}.woff2`]);
  const warmRequests = provider.requests.length;
  provider.online = false;
  await buildOnce();
  assert.equal(provider.requests.length, warmRequests, "the warm build stays offline");
  assert.deepEqual(
    new Uint8Array(await readFile(join(root, "dist", "spin-fonts", `${face.digest}.woff2`))),
    face.bytes,
  );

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
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  try {
    const context = await browser.newContext();
    const external: string[] = [];
    const fontUrls: string[] = [];
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") {
        external.push(url.href);
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on("response", (response) => {
      if (response.url().includes("spin-fonts")) fontUrls.push(new URL(response.url()).pathname);
    });
    await page.goto(`http://127.0.0.1:${server.port}/app/`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.fonts.check('400 16px "Chakra Petch"'));
    assert.deepEqual(external, []);
    const allPlatform = await platformFonts(page, "#body");
    const custom = allPlatform.filter((entry) => entry.endsWith(":true"));
    assert.ok(
      custom.some((entry) => entry.startsWith("Chakra Petch")),
      JSON.stringify(allPlatform),
    );
    const accent = await page
      .locator("#accent")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    const note = (await page.locator("nebula-notice-note").innerText()).trim();
    assert.deepEqual(fontUrls, [`/app/spin-fonts/${face.digest}.woff2`]);
    return { fontFiles, platform: custom, fontPaths: fontUrls, accent, note };
  } finally {
    await browser.close();
    await server.stop(true);
  }
}

let providerBaseUrl: string | undefined;

async function toolAnswers(root: string): Promise<{
  brands: unknown;
  tag?: string;
  project: unknown;
}> {
  const brandLines: string[] = [];
  const brandCode = await run(
    ["brand", "list", "--root", root, "--format", "json"],
    (line) => brandLines.push(line),
    () => {},
  );
  assert.equal(brandCode, 0);
  const brands = JSON.parse(brandLines.join("\n")) as unknown;
  const componentLines: string[] = [];
  const componentCode = await run(
    ["component", "list", "--root", root, "--format", "json"],
    (line) => componentLines.push(line),
    () => {},
  );
  assert.equal(componentCode, 0);
  const components = JSON.parse(componentLines.join("\n")) as Array<{
    name: string;
    tags?: string[];
  }>;
  const tag = components
    .flatMap((entry) => entry.tags ?? [])
    .find((candidate) => candidate === "nebula-notice-note");
  const report = await detectProject(root);
  return {
    brands,
    ...(tag === undefined ? {} : { tag }),
    project: {
      role: report.topology?.role,
      writable: report.topology?.writable,
      integrationFile: report.topology?.integrationFile,
      designSystem: report.topology?.designSystem,
      policy: report.topology?.policy,
    },
  };
}

test("shared two-brand check: folder and packed consume the same fonts, imports and tool answers", async () => {
  const spaceGrotesk = await loadFace({
    family: "Space Grotesk",
    id: "space-grotesk",
    release: "5.3.1",
    subset: "latin",
    file: "latin-wght-normal.woff2",
    weight: "300 700",
    axes: ["wght"],
    fixture: "space-grotesk-latin-wght-normal.woff2",
  });
  const chakra = await loadFace({
    family: "Chakra Petch",
    id: "chakra-petch",
    release: "5.3.1",
    subset: "latin",
    file: "latin-400-normal.woff2",
    weight: "400",
    fixture: "chakra-petch-latin-400-normal.woff2",
  });
  const provider = {
    online: true,
    requests: [] as string[],
  };
  const byPath = new Map([
    [spaceGrotesk.urlPath, spaceGrotesk],
    [chakra.urlPath, chakra],
  ]);
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      provider.requests.push(pathname);
      if (!provider.online) return new Response("offline", { status: 503 });
      const face = byPath.get(pathname);
      if (face === undefined) return new Response("missing", { status: 404 });
      return new Response(face.bytes as unknown as BodyInit, {
        headers: { "content-type": "font/woff2" },
      });
    },
  });
  providerBaseUrl = `http://127.0.0.1:${server.port}/fontsource`;
  const workspace = await mkdtemp(join(tmpdir(), "spin-join-shared-"));
  try {
    await writeFile(
      join(workspace, "package.json"),
      JSON.stringify({ name: "joined-workspace", private: true, workspaces: ["packages/*", "apps/*"] }),
    );
    const pkg = await packageFixture(workspace, spaceGrotesk, chakra);
    await mkdir(join(workspace, "node_modules/@acme"), { recursive: true });
    await symlink(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
    await symlink(
      resolve(repo, "node_modules/@spinjs"),
      join(workspace, "node_modules/@spinjs"),
      "dir",
    );
    const folderConsumer = join(workspace, "apps/site");
    await writeConsumer(folderConsumer);
    const folderCache = await mkdtemp(join(tmpdir(), "spin-join-folder-cache-"));
    const folderCheck = await buildAndRender(folderConsumer, chakra, folderCache, provider);

    const packDir = await mkdtemp(join(tmpdir(), "spin-join-pack-"));
    await runCommand(pkg, ["npm", "pack", "--pack-destination", packDir, "--silent"]);
    const tarball = (await readdir(packDir)).find((entry) => entry.endsWith(".tgz"));
    assert.ok(tarball !== undefined, "npm pack produced a tarball");
    const packedConsumer = await mkdtemp(join(tmpdir(), "spin-join-packed-consumer-"));
    try {
      await mkdir(join(packedConsumer, "src"), { recursive: true });
      await writeConsumer(packedConsumer);
      await runCommand(packedConsumer, [
        "npm",
        "install",
        "--no-audit",
        "--no-fund",
        "--ignore-scripts",
        "--legacy-peer-deps",
        "--no-save",
        join(packDir, tarball),
      ]);
      await mkdir(join(packedConsumer, "node_modules/@spinjs"), { recursive: true });
      await symlink(
        resolve(repo, "packages/dev"),
        join(packedConsumer, "node_modules/@spinjs/dev"),
        "dir",
      );
      await symlink(
        resolve(repo, "packages/runtime"),
        join(packedConsumer, "node_modules/@spinjs/spin"),
        "dir",
      );
      const packedCache = await mkdtemp(join(tmpdir(), "spin-join-packed-cache-"));
      const packedCheck = await buildAndRender(packedConsumer, chakra, packedCache, provider);
      assert.deepEqual(packedCheck, folderCheck, "folder and packed builds agree");
      assert.equal(packedCheck.accent, "rgb(124, 58, 237)");
      assert.equal(packedCheck.note, "Joined note");

      const folderAnswers = await toolAnswers(folderConsumer);
      const packedAnswers = await toolAnswers(packedConsumer);
      assert.deepEqual(folderAnswers.brands, packedAnswers.brands);
      assert.equal(folderAnswers.tag, packedAnswers.tag);
      const projectWithoutRoot = (answers: typeof folderAnswers) => {
        const project = answers.project as {
          designSystem?: { name?: string; root?: string; external?: boolean };
        };
        return {
          ...(answers.project as Record<string, unknown>),
          designSystem: project.designSystem
            ? { ...project.designSystem, root: "<root>" }
            : undefined,
        };
      };
      assert.deepEqual(projectWithoutRoot(folderAnswers), projectWithoutRoot(packedAnswers));
      assert.deepEqual(folderAnswers.brands, ["zebra"]);
      assert.equal(folderAnswers.tag, "nebula-notice-note");
      assert.deepEqual(folderAnswers.project, {
        role: "consumer",
        writable: false,
        integrationFile: "spin.ts",
        designSystem: { name: "@acme/orbit", root: join(pkg, "spin"), external: true },
        policy: {
          brand: "zebra",
          utilities: ["layout", "spacing"],
          include: ["src/**"],
          prefix: "nebula",
        },
      });
      assert.deepEqual(packedAnswers.project, {
        role: "consumer",
        writable: false,
        integrationFile: "spin.ts",
        designSystem: {
          name: "@acme/orbit",
          root: join(packedConsumer, "node_modules/@acme/orbit/spin"),
          external: true,
        },
        policy: {
          brand: "zebra",
          utilities: ["layout", "spacing"],
          include: ["src/**"],
          prefix: "nebula",
        },
      });
      const packedInstalled = join(packedConsumer, "node_modules/@acme/orbit");
      assert.deepEqual(await toolAnswers(packedInstalled), {
        brands: ["amber", "zebra"],
        tag: "nebula-notice-note",
        project: {
          role: "design-system",
          writable: true,
          integrationFile: "spin/index.ts",
          designSystem: { name: "@acme/orbit", root: join(packedInstalled, "spin"), external: false },
          policy: { prefix: "nebula" },
        },
      });
      const folderPackageAnswers = await toolAnswers(pkg);
      assert.deepEqual(
        { brands: folderPackageAnswers.brands, tag: folderPackageAnswers.tag },
        { brands: ["amber", "zebra"], tag: "nebula-notice-note" },
      );
      await rm(packedCache, { recursive: true, force: true });
      await rm(packedConsumer, { recursive: true, force: true });
    } finally {
      await rm(packDir, { recursive: true, force: true });
      await rm(packedConsumer, { recursive: true, force: true });
    }
    await rm(folderCache, { recursive: true, force: true });
    clearIntegrationCache(pkg);
    clearIntegrationCache(folderConsumer);
  } finally {
    providerBaseUrl = undefined;
    server.stop(true);
    await rm(workspace, { recursive: true, force: true });
  }
}, 240_000);
