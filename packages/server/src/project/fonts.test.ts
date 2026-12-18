import { test } from "bun:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ManagedFontDeclaration } from "@spinjs/theme/base";
import {
  FontAcquisitionError,
  acquireFontAsset,
  acquireFontAssets,
  fontIntegrityFor,
  fontSourceLabel,
  fontSourceUrl,
  loadFontCatalogue,
  resolveFontFace,
  type FontProviderOptions,
} from "./fonts.ts";

const BYTES = new Uint8Array([0x77, 0x4f, 0x46, 0x32, 1, 2, 3, 4, 5]);

function fontWith(integrity: string, family = "Space Grotesk"): ManagedFontDeclaration {
  return {
    family,
    weight: "300 700",
    style: "normal",
    source: {
      provider: "fontsource",
      id: "space-grotesk",
      release: "5.3.1",
      subset: "latin",
      axes: ["wght"],
      file: "latin-wght-normal.woff2",
      integrity,
      license: {
        spdx: "OFL-1.1",
        source: "https://api.fontsource.org/v1/fonts/space-grotesk",
      },
    },
  };
}

function provider(
  handler: (request: Request) => Response | Promise<Response>,
): { baseUrl: string; requests: () => number; stop: () => void } {
  let count = 0;
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      count++;
      return handler(request);
    },
  });
  return {
    baseUrl: `http://127.0.0.1:${server.port}/fontsource`,
    requests: () => count,
    stop: () => server.stop(true),
  };
}

async function withCache(run: (cacheDir: string) => Promise<void>): Promise<void> {
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-cache-"));
  try {
    await run(cacheDir);
  } finally {
    await rm(cacheDir, { recursive: true, force: true });
  }
}

test("the provider URL uses the exact release and the variable namespace", () => {
  const integrity = fontIntegrityFor(BYTES);
  const source = fontWith(integrity).source;
  assert.equal(
    fontSourceUrl(source, "https://fixture.test/fontsource/"),
    "https://fixture.test/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2",
  );
  assert.equal(fontSourceLabel(source), "fontsource/space-grotesk@5.3.1/latin-wght-normal.woff2");
});

test("a cold fetch verifies, caches atomically, and warm builds need no network", async () => {
  const integrity = fontIntegrityFor(BYTES);
  const font = fontWith(integrity);
  const server = provider((request) => {
    assert.equal(new URL(request.url).pathname, "/fontsource/space-grotesk:vf@5.3.1/latin-wght-normal.woff2");
    return new Response(BYTES as unknown as BodyInit, { headers: { "content-type": "font/woff2" } });
  });
  try {
    await withCache(async (cacheDir) => {
      const options: FontProviderOptions = {
        cacheDir,
        providerBaseUrl: server.baseUrl,
        timeoutMs: 5_000,
      };
      const first = await acquireFontAsset(font, options);
      assert.equal(first.bytes.byteLength, BYTES.byteLength);
      assert.equal(first.fileName.endsWith(".woff2"), true);
      assert.equal(first.digest.length, 64);
      const cached = await readFile(first.cachePath);
      assert.deepEqual(new Uint8Array(cached), BYTES);
      assert.equal(server.requests(), 1);

      const offline: FontProviderOptions = {
        ...options,
        fetch: (() => {
          throw new TypeError("network unavailable");
        }) as unknown as typeof fetch,
      };
      const warm = await acquireFontAsset(font, offline);
      assert.deepEqual(warm.bytes, BYTES);
      assert.equal(warm.cachePath, first.cachePath);
      assert.equal(server.requests(), 1);
    });
  } finally {
    server.stop();
  }
});

test("a cold offline failure names the family, source and recovery cache", async () => {
  await withCache(async (cacheDir) => {
    const font = fontWith(fontIntegrityFor(BYTES));
    await assert.rejects(
      acquireFontAsset(font, {
        cacheDir,
        fetch: (() => {
          throw new TypeError("socket refused");
        }) as unknown as typeof fetch,
      }),
      (error: unknown) => {
        assert(error instanceof FontAcquisitionError);
        assert.equal(error.code, "offline");
        assert.match(error.message, /Space Grotesk/);
        assert.match(error.message, /fontsource\/space-grotesk@5\.3\.1\/latin-wght-normal\.woff2/);
        assert.match(error.message, /restore the font cache/);
        assert.ok(error.message.includes(cacheDir), error.message);
        return true;
      },
    );
  });
});

test("downloaded bytes that miss the pinned integrity are refused with both digests", async () => {
  const expected = fontIntegrityFor(BYTES);
  const wrong = new Uint8Array([9, 9, 9]);
  const actual = fontIntegrityFor(wrong);
  const font = fontWith(expected);
  let reply: Uint8Array = wrong;
  const server = provider(() => new Response(reply as unknown as BodyInit, { headers: { "content-type": "font/woff2" } }));
  try {
    await withCache(async (cacheDir) => {
      const options: FontProviderOptions = { cacheDir, providerBaseUrl: server.baseUrl };
      await assert.rejects(acquireFontAsset(font, options), (error: unknown) => {
        assert(error instanceof FontAcquisitionError);
        assert.equal(error.code, "integrity");
        assert.ok(error.message.includes(expected), error.message);
        assert.ok(error.message.includes(actual), error.message);
        assert.match(error.message, /Space Grotesk/);
        assert.match(error.message, /fontsource\/space-grotesk@5\.3\.1/);
        return true;
      });
      reply = BYTES;
      const good = await acquireFontAsset(font, options);
      assert.deepEqual(good.bytes, BYTES);
    });
  } finally {
    server.stop();
  }
});

test("a corrupt cache entry fails offline with its path and repairs when the provider returns", async () => {
  const integrity = fontIntegrityFor(BYTES);
  const font = fontWith(integrity);
  const server = provider(() => new Response(BYTES as unknown as BodyInit, { headers: { "content-type": "font/woff2" } }));
  try {
    await withCache(async (cacheDir) => {
      const cachePath = join(cacheDir, "fontsource", "space-grotesk", "5.3.1", "latin-wght-normal.woff2");
      await mkdir(join(cacheDir, "fontsource", "space-grotesk", "5.3.1"), { recursive: true });
      await writeFile(cachePath, new Uint8Array([1, 1]));
      const offline = {
        cacheDir,
        providerBaseUrl: server.baseUrl,
        fetch: (() => {
          throw new TypeError("offline");
        }) as unknown as typeof fetch,
      } satisfies FontProviderOptions;
      await assert.rejects(acquireFontAsset(font, offline), (error: unknown) => {
        assert(error instanceof FontAcquisitionError);
        assert.equal(error.code, "integrity");
        assert.ok(error.message.includes(cachePath), error.message);
        assert.match(error.message, /delete .* to re-download/);
        assert.match(error.message, /Space Grotesk/);
        return true;
      });
      const repaired = await acquireFontAsset(font, { cacheDir, providerBaseUrl: server.baseUrl });
      assert.deepEqual(repaired.bytes, BYTES);
      assert.deepEqual(new Uint8Array(await readFile(cachePath)), BYTES);
    });
  } finally {
    server.stop();
  }
});

test("a missing provider variant names the status and URL", async () => {
  const font = fontWith(fontIntegrityFor(BYTES));
  const server = provider(() => new Response("missing", { status: 404 }));
  try {
    await withCache(async (cacheDir) => {
      await assert.rejects(
        acquireFontAsset(font, { cacheDir, providerBaseUrl: server.baseUrl }),
        (error: unknown) => {
          assert(error instanceof FontAcquisitionError);
          assert.equal(error.code, "http");
          assert.match(error.message, /HTTP 404/);
          assert.match(error.message, /Space Grotesk/);
          assert.match(error.message, /fontsource\/space-grotesk@5\.3\.1\/latin-wght-normal\.woff2/);
          assert.match(error.message, /recovery: verify the pinned release/i);
          return true;
        },
      );
    });
  } finally {
    server.stop();
  }
});

test("oversized responses stop at the byte limit", async () => {
  const font = fontWith(fontIntegrityFor(BYTES));
  const server = provider(() => new Response(BYTES as unknown as BodyInit, { headers: { "content-type": "font/woff2" } }));
  try {
    await withCache(async (cacheDir) => {
      await assert.rejects(
        acquireFontAsset(font, { cacheDir, providerBaseUrl: server.baseUrl, maxBytes: 4 }),
        (error: unknown) => {
          assert(error instanceof FontAcquisitionError);
          assert.equal(error.code, "size");
          assert.match(error.message, /4-byte limit/);
          assert.match(error.message, /Space Grotesk/);
          return true;
        },
      );
    });
  } finally {
    server.stop();
  }
});

test("concurrent acquisitions of one face share a request, and roles share a file", async () => {
  const integrity = fontIntegrityFor(BYTES);
  const font = fontWith(integrity);
  const duplicateRole = fontWith(integrity, "Alias Family");
  let requests = 0;
  await withCache(async (cacheDir) => {
    const fetcher = (async () => {
      requests++;
      await Bun.sleep(20);
      return new Response(BYTES as unknown as BodyInit, { headers: { "content-type": "font/woff2" } });
    }) as unknown as typeof fetch;
    const options: FontProviderOptions = {
      cacheDir,
      providerBaseUrl: "https://fixture.test/fontsource",
      fetch: fetcher,
    };
    const [a, b] = await Promise.all([
      acquireFontAsset(font, options),
      acquireFontAsset(font, options),
    ]);
    assert.equal(requests, 1);
    assert.equal(a.fileName, b.fileName);
    const assets = await acquireFontAssets([font, duplicateRole], options);
    assert.equal(assets.length, 1);
    assert.equal(requests, 1);
  });
});

test("a selected catalogue face resolves to a pinned, cached managed declaration", async () => {
  const metadata = {
    id: "space-grotesk",
    family: "Space Grotesk",
    subsets: ["latin", "latin-ext"],
    weights: [300, 400, 500, 600, 700],
    styles: ["normal"],
    variable: true,
    license: "OFL-1.1",
    npmVersion: "5.3.1",
    defSubset: "latin",
    unicodeRange: { latin: "U+0000-00FF,U+2000-206F" },
  };
  const requests: string[] = [];
  const server = provider((request) => {
    const pathname = new URL(request.url).pathname;
    requests.push(pathname);
    if (pathname === "/metadata/space-grotesk") return Response.json(metadata);
    if (pathname === "/fonts/space-grotesk:vf@5.3.1/latin-wght-normal.woff2") {
      return new Response(BYTES as unknown as BodyInit, { headers: { "content-type": "font/woff2" } });
    }
    return new Response("missing", { status: 404 });
  });
  try {
    await withCache(async (cacheDir) => {
      const options: FontProviderOptions = {
        cacheDir,
        providerBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/fonts"),
        metadataBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/metadata"),
      };
      const declaration = await resolveFontFace({ id: "space-grotesk" }, options);
      assert.deepEqual(declaration, {
        family: "Space Grotesk",
        weight: "300 700",
        style: "normal",
        display: "swap",
        unicodeRange: "U+0000-00FF,U+2000-206F",
        source: {
          provider: "fontsource",
          id: "space-grotesk",
          release: "5.3.1",
          subset: "latin",
          axes: ["wght"],
          file: "latin-wght-normal.woff2",
          integrity: fontIntegrityFor(BYTES),
          license: {
            spdx: "OFL-1.1",
            source: "http://127.0.0.1:" + new URL(options.metadataBaseUrl!).port + "/metadata/space-grotesk",
          },
        },
      });
      const before = requests.length;
      const cached = await acquireFontAsset(declaration, options);
      assert.deepEqual(cached.bytes, BYTES);
      assert.equal(requests.length, before, "resolution populated the warm cache");
    });
  } finally {
    server.stop();
  }
});

test("static face selection pins the requested weight and refuses an unpublished one", async () => {
  const metadata = {
    id: "static-face",
    family: "Static Face",
    subsets: ["latin"],
    weights: [400, 700],
    styles: ["normal", "italic"],
    variable: false,
    license: "OFL-1.1",
    npmVersion: "2.0.0",
    unicodeRange: { latin: "U+0000-00FF" },
  };
  const server = provider((request) => {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/metadata/static-face") return Response.json(metadata);
    if (pathname === "/fonts/static-face@2.0.0/latin-700-normal.woff2") {
      return new Response(BYTES as unknown as BodyInit, { headers: { "content-type": "font/woff2" } });
    }
    return new Response("missing", { status: 404 });
  });
  try {
    await withCache(async (cacheDir) => {
      const options: FontProviderOptions = {
        cacheDir,
        providerBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/fonts"),
        metadataBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/metadata"),
      };
      const face = await resolveFontFace({ id: "static-face", weight: 700 }, options);
      assert.equal(face.weight, "700");
      assert.equal(face.source.file, "latin-700-normal.woff2");
      assert.equal("axes" in face.source, false);
      await assert.rejects(
        resolveFontFace({ id: "static-face", weight: 500 }, options),
        /no weight 500 — available: 400, 700/,
      );
    });
  } finally {
    server.stop();
  }
});

test("the catalogue reports entries separately from an outage", async () => {
  const list = [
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
  ];
  const server = provider((request) =>
    new URL(request.url).pathname === "/catalogue"
      ? Response.json(list)
      : new Response("missing", { status: 404 })
  );
  try {
    const ok = await loadFontCatalogue({
      metadataBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/catalogue"),
    });
    assert.equal(ok.error, null);
    assert.deepEqual(ok.entries.map((entry) => [entry.id, entry.family]), [
      ["space-grotesk", "Space Grotesk"],
    ]);
    const outage = await loadFontCatalogue({
      metadataBaseUrl: `${server.baseUrl.replace(/\/fontsource$/, "/missing")}`,
    });
    assert.equal(outage.entries.length, 0);
    assert.match(outage.error ?? "", /HTTP 404/);
  } finally {
    server.stop();
  }
});

test("unsafe provider metadata is rejected before fetching a font or touching the cache", async () => {
  const metadataFor = (pathname: string): Record<string, unknown> | null => {
    if (pathname === "/metadata/bad-subset") {
      return {
        id: "bad-subset",
        family: "Bad Subset",
        subsets: ["../escape"],
        weights: [400],
        styles: ["normal"],
        variable: false,
        license: "OFL-1.1",
        npmVersion: "1.0.0",
        unicodeRange: {},
      };
    }
    if (pathname === "/metadata/bad-style") {
      return {
        id: "bad-style",
        family: "Bad Style",
        subsets: ["latin"],
        weights: [400],
        styles: ["../escape"],
        variable: false,
        license: "OFL-1.1",
        npmVersion: "1.0.0",
        unicodeRange: {},
      };
    }
    if (pathname === "/metadata/bad-id") {
      return {
        id: "../escape",
        family: "Bad Id",
        subsets: ["latin"],
        weights: [400],
        styles: ["normal"],
        variable: false,
        license: "OFL-1.1",
        npmVersion: "1.0.0",
        unicodeRange: {},
      };
    }
    return null;
  };
  const requests: string[] = [];
  const server = provider((request) => {
    const pathname = new URL(request.url).pathname;
    requests.push(pathname);
    const metadata = metadataFor(pathname);
    if (metadata !== null) return Response.json(metadata);
    return new Response("missing", { status: 404 });
  });
  try {
    await withCache(async (cacheDir) => {
      const options: FontProviderOptions = {
        cacheDir,
        providerBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/fonts"),
        metadataBaseUrl: server.baseUrl.replace(/\/fontsource$/, "/metadata"),
      };
      for (const id of ["bad-subset", "bad-style", "bad-id"]) {
        await assert.rejects(
          resolveFontFace({ id }, options),
          /unsafe/,
          `${id} is refused`,
        );
      }
      assert.equal(requests.some((path) => path.startsWith("/fonts/")), false);
      assert.deepEqual(await readdir(cacheDir), []);
    });
  } finally {
    server.stop();
  }
});
