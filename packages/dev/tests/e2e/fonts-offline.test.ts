import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");
const fixturePath = resolve(
  import.meta.dir,
  "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
);
const DIGEST = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";
const CACHE_REL = join("fontsource", "space-grotesk", "5.3.1", "latin-wght-normal.woff2");
const SOURCE_LABEL = "fontsource/space-grotesk@5.3.1/latin-wght-normal.woff2";

async function fixtureApp(): Promise<{ root: string; cacheDir: string }> {
  const root = await mkdtemp(join(tmpdir(), "spin-font-offline-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-offline-cache-"));
  await writeFile(join(root, "package.json"), JSON.stringify({ name: "offline-app", type: "module" }));
  await mkdir(join(root, "src"), { recursive: true });
  await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html lang="en"><body><h1 id="title">Offline</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
  );
  await writeFile(
    join(root, "src/main.ts"),
    [
      'import "glassmorphic-ui/styles.css";',
      'import { ui } from "@spinjs/spin";',
      'document.getElementById("title")!.className = ui({ textStyle: "display" });',
      "",
    ].join("\n"),
  );
  return { root, cacheDir };
}

async function vBuild(root: string): Promise<void> {
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { glassmorphic: { $extends: "glassmorphic" } } };\n`,
    );
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      base: "/app/",
      plugins: [
        spin.vite({
          studio: false,
        }),
      ],
      build: { outDir: "dist", emptyOutDir: true },
    });
}

async function withEnv<T>(cacheDir: string, providerBase: string, run: () => Promise<T>): Promise<T> {
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  process.env["SPIN_FONT_PROVIDER_URL"] = providerBase;
  process.env["SPIN_FONT_CACHE"] = cacheDir;
  try {
    return await run();
  } finally {
    if (priorBase === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
  }
}

test("a warm build completes offline from the verified font cache", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  let online = true;
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      if (!online) return new Response("gone", { status: 503 });
      if (new URL(request.url).pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes as unknown as BodyInit, {
          headers: { "content-type": "font/woff2" },
        });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const { root, cacheDir } = await fixtureApp();
  try {
    await withEnv(cacheDir, `http://127.0.0.1:${server.port}/fontsource`, async () => {
      await vBuild(root);
      online = false;
      await vBuild(root);
      assert.deepEqual(
        new Uint8Array(await readFile(join(root, "dist", "spin-fonts", `${DIGEST}.woff2`))),
        fixtureBytes,
      );
    });
  } finally {
    server.stop(true);
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);

test("a cold offline build fails naming the family, source and recovery cache", async () => {
  const { root, cacheDir } = await fixtureApp();
  try {
    await withEnv(cacheDir, "http://127.0.0.1:9/fontsource", async () => {
      await assert.rejects(vBuild(root), (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        assert.match(message, /Space Grotesk/);
        assert.ok(message.includes(SOURCE_LABEL), message);
        assert.match(message, /offline or unreachable/);
        assert.ok(message.includes(cacheDir), message);
        return true;
      });
    });
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);

test("a corrupt cache entry offline fails with its path and recovery action", async () => {
  const { root, cacheDir } = await fixtureApp();
  try {
    const cachePath = join(cacheDir, CACHE_REL);
    await mkdir(join(cacheDir, "fontsource", "space-grotesk", "5.3.1"), { recursive: true });
    await writeFile(cachePath, new Uint8Array([1, 2, 3]));
    await withEnv(cacheDir, "http://127.0.0.1:9/fontsource", async () => {
      await assert.rejects(vBuild(root), (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        assert.match(message, /Space Grotesk/);
        assert.ok(message.includes(SOURCE_LABEL), message);
        assert.ok(message.includes(cachePath), message);
        assert.match(message, /delete .* to re-download/);
        return true;
      });
    });
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);

test("a deliberate system stack builds with no provider and no font cache", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-font-system-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-system-cache-"));
  const providerRequests: string[] = [];
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      providerRequests.push(new URL(request.url).pathname);
      return new Response("unexpected", { status: 500 });
    },
  });
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "system-app", type: "module" }));
    await mkdir(join(root, "src"), { recursive: true });
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html lang="en"><body><h1>System</h1><script type="module" src="/src/main.ts"></script></body></html>\n',
    );
    await writeFile(join(root, "src/main.ts"), 'import "system-ui/styles.css";\n');
    const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
    const font = doc["font"] as Record<string, Record<string, Record<string, unknown>>>;
    font["family"]!["sans"]!["$value"] = '"Avenir Next", system-ui, sans-serif';
    font["family"]!["heading"]!["$value"] = "{font.family.sans}";
    font["family"]!["body"]!["$value"] = "{font.family.sans}";
    doc["$extensions"] = {
      spin: {
        fonts: [
          {
            family: "Space Grotesk",
            weight: "300 700",
            style: "normal",
            source: {
              provider: "fontsource",
              id: "space-grotesk",
              release: "5.3.1",
              subset: "latin",
              axes: ["wght"],
              file: "latin-wght-normal.woff2",
              integrity: "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=",
              license: {
                spdx: "OFL-1.1",
                source: "https://api.fontsource.org/v1/fonts/space-grotesk",
              },
            },
          },
        ],
      },
    };
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { system: ${JSON.stringify(doc)} } };\n`,
    );
    await withEnv(cacheDir, `http://127.0.0.1:${provider.port}/fontsource`, async () => {
      await build({
        root,
        configFile: false,
        logLevel: "silent",
        base: "/app/",
        plugins: [spin.vite({ studio: false })],
        build: { outDir: "dist", emptyOutDir: true },
      });
    });
    assert.deepEqual(providerRequests, []);
    assert.equal(
      await Bun.file(join(root, "dist", "index.html")).exists(),
      true,
      "system-only build completes without any provider",
    );
  } finally {
    provider.stop(true);
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);
