import { test } from "bun:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fontSourceUrl, resolveFontFace } from "@spinjs/server/project";

test("real Fontsource smoke: pinned URL, bytes, integrity and license", async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), "spin-font-smoke-"));
  const priorBase = process.env["SPIN_FONT_PROVIDER_URL"];
  const priorMetadata = process.env["SPIN_FONT_METADATA_URL"];
  delete process.env["SPIN_FONT_PROVIDER_URL"];
  delete process.env["SPIN_FONT_METADATA_URL"];
  try {
    const face = await resolveFontFace({ id: "space-grotesk" }, { cacheDir });
    assert.equal(face.family, "Space Grotesk");
    assert.match(face.source.release, /^\d+\.\d+\.\d+$/);
    assert.notEqual(face.source.release, "latest");
    assert.equal(face.source.file, "latin-wght-normal.woff2");
    assert.equal(face.source.license.spdx, "OFL-1.1");
    assert.match(face.source.license.source, /^https:\/\/api\.fontsource\.org\/v1\/fonts\/space-grotesk$/);
    assert.ok(face.source.integrity.startsWith("sha256-"));
    assert.ok((face.unicodeRange ?? "").includes("U+0000-00FF"));

    const url = fontSourceUrl(face.source);
    assert.equal(
      url,
      `https://cdn.jsdelivr.net/fontsource/fonts/space-grotesk:vf@${face.source.release}/latin-wght-normal.woff2`,
    );
    const response = await fetch(url);
    assert.equal(response.status, 200);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const actual = `sha256-${createHash("sha256").update(bytes).digest("base64")}`;
    assert.equal(actual, face.source.integrity, "pinned integrity matches live bytes");
    assert.ok(bytes.byteLength > 1000, `bytes: ${bytes.byteLength}`);
    assert.equal(response.headers.get("content-type"), "font/woff2");
  } finally {
    if (priorBase !== undefined) process.env["SPIN_FONT_PROVIDER_URL"] = priorBase;
    if (priorMetadata !== undefined) process.env["SPIN_FONT_METADATA_URL"] = priorMetadata;
    await rm(cacheDir, { recursive: true, force: true });
  }
}, 120_000);
