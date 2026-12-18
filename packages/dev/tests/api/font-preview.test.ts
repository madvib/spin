import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { designLanguages, type ThemeDocument } from "@spinjs/theme";
import { createSpinApp, rpcHandler } from "../../src/api/index.ts";
import { setProjectRoot } from "@spinjs/server/procedures";

const fixturePath = resolve(
  import.meta.dir,
  "../../../server/tests/fixtures/fontsource/space-grotesk-latin-wght-normal.woff2",
);
const DIGEST = "0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d";
const INTEGRITY = "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=";

async function call<T>(procedure: string, input: unknown): Promise<T> {
  const { response } = await rpcHandler.handle(
    new Request(`http://test/rpc${procedure}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ json: input }),
    }),
    { prefix: "/rpc" },
  );
  assert.ok(response !== undefined, `${procedure} matched`);
  const body = (await response.text()) || "{}";
  return JSON.parse(body).json as T;
}

test("studio preview resolves a managed face to a served, verified asset URL", async () => {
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
  const server = Bun.serve({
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
            weights: [300, 400, 500, 600, 700],
            styles: ["normal"],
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
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-preview-cache-"));
  const root = await mkdtemp(join(tmpdir(), "spin-font-preview-root-"));
  const priorProvider = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorMetadata = process.env["SPIN_FONT_METADATA_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${server.port}/fontsource`;
    process.env["SPIN_FONT_METADATA_URL"] = `http://127.0.0.1:${server.port}/metadata`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    setProjectRoot(root);

    const resolved = await call<{
      face: { family: string; source: { release: string; file: string; integrity: string } } | null;
      error: string | null;
    }>("/fonts/face", { id: "space-grotesk" });
    assert.equal(resolved.error, null);
    assert.equal(resolved.face?.family, "Space Grotesk");
    assert.equal(resolved.face?.source.release, "5.3.1");
    assert.equal(resolved.face?.source.file, "latin-wght-normal.woff2");
    assert.equal(resolved.face?.source.integrity, INTEGRITY);

    const matchedCatalogue = await call<{ fonts: Array<{ id: string }>; error: string | null }>(
      "/fonts/catalog",
      { query: "space" },
    );
    assert.deepEqual(matchedCatalogue, {
      fonts: [
        {
          id: "space-grotesk",
          family: "Space Grotesk",
          subsets: ["latin"],
          weights: [300, 400, 500, 600, 700],
          styles: ["normal"],
          variable: true,
          category: "sans-serif",
        },
      ],
      error: null,
    });
    const zeroMatches = await call<{ fonts: unknown[]; error: string | null }>(
      "/fonts/catalog",
      { query: "no-such-catalogue-face-zz" },
    );
    assert.deepEqual(zeroMatches, { fonts: [], error: null });
    const liveMetadata = process.env["SPIN_FONT_METADATA_URL"]!;
    process.env["SPIN_FONT_METADATA_URL"] = "http://127.0.0.1:9/metadata";
    const offlineCatalogue = await call<{ fonts: unknown[]; error: string | null }>(
      "/fonts/catalog",
      { query: "space" },
    );
    process.env["SPIN_FONT_METADATA_URL"] = liveMetadata;
    assert.equal(offlineCatalogue.fonts.length, 0);
    assert.ok(
      typeof offlineCatalogue.error === "string" && offlineCatalogue.error.length > 0,
      "catalogue outage is reported separately from zero matches",
    );

    const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
    const font = doc["font"] as Record<string, Record<string, Record<string, unknown>>>;
    font["family"]!["sans"]!["$value"] = "Space Grotesk, sans-serif";
    font["family"]!["body"]!["$value"] = "{font.family.sans}";
    font["family"]!["heading"]!["$value"] = "{font.family.sans}";
    doc["$extensions"] = {
      spin: {
        fonts: [
          {
            family: "Space Grotesk",
            weight: "300 700",
            style: "normal",
            display: "swap",
            unicodeRange: metadata.unicodeRange.latin,
            source: {
              provider: "fontsource",
              id: "space-grotesk",
              release: "5.3.1",
              subset: "latin",
              axes: ["wght"],
              file: "latin-wght-normal.woff2",
              integrity: INTEGRITY,
              license: {
                spdx: "OFL-1.1",
                source: `http://127.0.0.1:${server.port}/metadata/space-grotesk`,
              },
            },
          },
        ],
      },
    };
    const preview = await call<{ css: string; error: string | null }>("/preview/css", {
      text: JSON.stringify(doc as unknown as ThemeDocument),
      name: "probe",
    });
    assert.equal(preview.error, null);
    assert.match(preview.css, /font-family: "Space Grotesk";/);
    assert.ok(
      preview.css.includes(`src: url("/spin-fonts/${DIGEST}.woff2") format("woff2");`),
      preview.css.slice(0, 500),
    );

    const app = createSpinApp({ root, base: "/rpc" });
    const asset = await app.request(`http://localhost/spin-fonts/${DIGEST}.woff2`);
    assert.equal(asset.status, 200);
    assert.equal(asset.headers.get("content-type"), "font/woff2");
    assert.equal(asset.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assert.deepEqual(new Uint8Array(await asset.arrayBuffer()), fixtureBytes);
    const missing = await app.request(`http://localhost/spin-fonts/${"0".repeat(64)}.woff2`);
    assert.equal(missing.status, 404);
  } finally {
    if (priorProvider === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorProvider;
    if (priorMetadata === undefined) delete process.env["SPIN_FONT_METADATA_URL"];
    else process.env["SPIN_FONT_METADATA_URL"] = priorMetadata;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    server.stop(true);
    await rm(cacheDir, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test("preview acquires extension-declared managed fonts without a prior face call", async () => {
  const fixtureBytes = new Uint8Array(await readFile(fixturePath));
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const pathname = new URL(request.url).pathname;
      if (pathname === "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
        return new Response(fixtureBytes as unknown as BodyInit, {
          headers: { "content-type": "font/woff2" },
        });
      }
      return new Response("missing", { status: 404 });
    },
  });
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-preview-ext-cache-"));
  const root = await mkdtemp(join(tmpdir(), "spin-font-preview-ext-root-"));
  const priorProvider = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorCache = process.env["SPIN_FONT_CACHE"];
  try {
    process.env["SPIN_FONT_PROVIDER_URL"] = `http://127.0.0.1:${server.port}/fontsource`;
    process.env["SPIN_FONT_CACHE"] = cacheDir;
    setProjectRoot(root);

    const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
    doc["$extensions"] = {
      spin: {
        fonts: [
          {
            family: "Space Grotesk",
            weight: "300 700",
            style: "normal",
            display: "swap",
            source: {
              provider: "fontsource",
              id: "space-grotesk",
              release: "5.3.1",
              subset: "latin",
              axes: ["wght"],
              file: "latin-wght-normal.woff2",
              integrity: INTEGRITY,
              license: { spdx: "OFL-1.1", source: `http://127.0.0.1:${server.port}/metadata/space-grotesk` },
            },
          },
        ],
      },
    };
    const preview = await call<{ css: string; error: string | null }>("/preview/css", {
      text: JSON.stringify(doc as unknown as ThemeDocument),
      name: "probe",
    });
    assert.equal(preview.error, null);

    const app = createSpinApp({ root, base: "/rpc" });
    const asset = await app.request(`http://localhost/spin-fonts/${DIGEST}.woff2`);
    assert.equal(asset.status, 200);
    assert.deepEqual(new Uint8Array(await asset.arrayBuffer()), fixtureBytes);
  } finally {
    if (priorProvider === undefined) delete process.env["SPIN_FONT_PROVIDER_URL"];
    else process.env["SPIN_FONT_PROVIDER_URL"] = priorProvider;
    if (priorCache === undefined) delete process.env["SPIN_FONT_CACHE"];
    else process.env["SPIN_FONT_CACHE"] = priorCache;
    server.stop(true);
    await rm(cacheDir, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});
