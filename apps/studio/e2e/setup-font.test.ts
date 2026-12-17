import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { withPage } from "./harness.ts";
import { startDaemon } from "../../../packages/server/src/daemon.ts";
import { endSetupSession, startSetupSession } from "../../../packages/server/src/project/index.ts";
import { createSpinApp } from "../../../packages/dev/src/api/index.ts";

const studioDir = resolve(import.meta.dir, "../dist");
const fixturePath = resolve(
  import.meta.dir,
  "../../../packages/server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
);

test("guided setup selects a catalogue face and persists its pinned source", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const metadata = {
    id: "space-grotesk",
    family: "Space Grotesk",
    subsets: ["latin"],
    weights: [300, 400, 500, 600, 700],
    styles: ["normal"],
    variable: true,
    license: "OFL-1.1",
    npmVersion: "5.3.1",
    defSubset: "latin",
    unicodeRange: {
      latin:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  };
  const provider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      if (pathname === "/metadata/space-grotesk") return Response.json(metadata);
      if (pathname === "/metadata") {
        return Response.json([
          {
            id: "space-grotesk",
            family: "Space Grotesk",
            subsets: ["latin"],
            weights: metadata.weights,
            styles: metadata.styles,
            variable: true,
            category: "sans-serif",
            license: "OFL-1.1",
          },
        ]);
      }
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes as unknown as BodyInit, {
          headers: { "content-type": "font/woff2" },
        });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const root = await mkdtemp(join(tmpdir(), "spin-studio-font-"));
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-studio-font-cache-"));
  const priorProvider = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorMetadata = process.env["SPIN_FONT_METADATA_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${provider.port}/fontsource`;
  process.env["SPIN_FONT_METADATA_URL"] = `http://127.0.0.1:${provider.port}/metadata`;
  process.env["SPIN_FONT_CACHE"] = cacheDir;
  let daemon: Awaited<ReturnType<typeof startDaemon>> | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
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
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>',
    );
    await writeFile(join(root, "src/main.ts"), "console.log('app');\n");
    const session = await startSetupSession(root);
    daemon = await startDaemon({
      root,
      app: createSpinApp({ root, base: "/rpc", studioDir }),
      port: 0,
    });
    const url = new URL(`/studio/init?cap=${encodeURIComponent(session.capability)}`, daemon.url).toString();
    await withPage(async (page) => {
      const p = page.page;
      await p.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      await p.waitForTimeout(500);
      await p.getByRole("button", { name: "Continue" }).click();
      await p.waitForTimeout(300);
      await p.getByLabel("Design system name").fill("orbit");
      await p.getByLabel("Brand name").fill("daylight");
      await p.getByRole("button", { name: /No preset/ }).click();
      await p.waitForTimeout(500);
      const input = p.locator('[data-testid="font-combobox-input"]').first();
      const catalogWait = p.waitForResponse((response) =>
        response.url().includes("fonts/catalog"),
      );
      await input.fill("Space Grotesk");
      await catalogWait;
      await p.waitForTimeout(150);
      const faceWait = p.waitForResponse((response) =>
        response.url().includes("fonts/face"),
      );
      await input.press("Enter");
      await faceWait;
      await p.waitForTimeout(400);
      await p.getByRole("button", { name: "Continue" }).click();
      await p.waitForTimeout(300);
      await p.getByRole("button", { name: "Manual installation" }).click();
      await p.getByRole("button", { name: "Review changes" }).click();
      await p.waitForTimeout(1000);
      await p.getByRole("button", { name: "Apply changes" }).click();
      await p.waitForTimeout(1200);
    });
    const tokens = JSON.parse(
      await readFile(join(root, "spin/daylight/tokens.json"), "utf8"),
    ) as {
      $extensions?: { spin?: { fonts?: Array<{ family: string; source?: { id: string; release: string; integrity: string } }> } };
      font?: { family?: Record<string, { $value?: string }> };
    };
    assert.equal(tokens.font?.family?.heading?.$value, '"Space Grotesk", ui-sans-serif, system-ui, sans-serif');
    const faces = tokens.$extensions?.spin?.fonts ?? [];
    assert.equal(faces.length, 1, JSON.stringify(faces));
    assert.equal(faces[0]!.family, "Space Grotesk");
    assert.equal(faces[0]!.source?.id, "space-grotesk");
    assert.equal(faces[0]!.source?.release, "5.3.1");
    assert.equal(faces[0]!.source?.integrity, "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=");
  } finally {
    daemon?.close();
    endSetupSession();
    if (priorProvider === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorProvider;
    if (priorMetadata === undefined) delete process.env["SPIN_FONT_METADATA_URL"];
    else process.env["SPIN_FONT_METADATA_URL"] = priorMetadata;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    provider.stop(true);
    await rm(root, { recursive: true, force: true });
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);
