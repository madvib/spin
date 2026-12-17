/** Managed font acquisition: validated provider URLs, verified files, a restorable cache. */

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import * as v from "valibot";
import {
  managedFontKey,
  type FontDisplay,
  type ManagedFontDeclaration,
} from "@spinjs/theme/base";

export const DEFAULT_FONT_PROVIDER_BASE = "https://cdn.jsdelivr.net/fontsource/fonts";
export const DEFAULT_FONT_METADATA_BASE = "https://api.fontsource.org/v1/fonts";
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_BYTES = 8_000_000;
const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/;
const SAFE_RELEASE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SAFE_SUBSET = /^[a-z0-9][a-z0-9-]*$/;
const SAFE_STYLE = /^[a-z0-9][a-z0-9-]*$/;
const SAFE_FILE = /^[a-z0-9][a-z0-9.,-]*\.woff2$/;
const SAFE_INTEGRITY = /^sha256-[A-Za-z0-9+/]+={0,2}$/;

export interface FontProviderOptions {
  /** Stable cache root; defaults to `$SPIN_FONT_CACHE` or the XDG cache home. */
  readonly cacheDir?: string;
  /** Provider origin prefix; defaults to the Fontsource CDN. */
  readonly providerBaseUrl?: string;
  /** Fontsource metadata API prefix; defaults to `$SPIN_FONT_METADATA_URL` or Fontsource. */
  readonly metadataBaseUrl?: string;
  /** Injected fetch for deterministic tests. */
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly maxBytes?: number;
}

export interface FontFaceSelection {
  readonly id: string;
  readonly weight?: number;
  readonly style?: string;
  readonly subset?: string;
  readonly display?: FontDisplay;
}

export interface FontCatalogueEntry {
  readonly id: string;
  readonly family: string;
  readonly subsets: readonly string[];
  readonly weights: readonly number[];
  readonly styles: readonly string[];
  readonly variable: boolean;
  readonly category: string;
  readonly license: string;
}

export interface FontCatalogueResult {
  readonly entries: readonly FontCatalogueEntry[];
  readonly error: string | null;
}

const FontMetadata = v.object({
  id: v.string(),
  family: v.string(),
  subsets: v.array(v.string()),
  weights: v.array(v.number()),
  styles: v.array(v.string()),
  variable: v.boolean(),
  license: v.string(),
  npmVersion: v.string(),
  defSubset: v.optional(v.string()),
  unicodeRange: v.record(v.string(), v.string()),
});
type FontMetadataValue = v.InferOutput<typeof FontMetadata>;

const CatalogueListEntry = v.object({
  id: v.string(),
  family: v.string(),
  subsets: v.array(v.string()),
  weights: v.array(v.number()),
  styles: v.array(v.string()),
  variable: v.boolean(),
  category: v.string(),
  license: v.optional(v.string()),
});

const metadataCache = new Map<string, FontMetadataValue>();
const catalogueCache = new Map<string, readonly FontCatalogueEntry[]>();
const metadataInflight = new Map<string, Promise<FontMetadataValue>>();
const catalogueInflight = new Map<string, Promise<FontCatalogueResult>>();

export interface AcquiredFontAsset {
  readonly key: string;
  readonly fileName: string;
  readonly digest: string;
  readonly bytes: Uint8Array;
  readonly integrity: string;
  readonly cachePath: string;
}

export type FontAcquisitionCode = "invalid" | "offline" | "http" | "integrity" | "size";

export class FontAcquisitionError extends Error {
  readonly code: FontAcquisitionCode;
  readonly family: string;
  readonly source: string;

  constructor(
    code: FontAcquisitionCode,
    family: string,
    source: string,
    detail: string,
    recovery: string,
    cause?: unknown,
  ) {
    super(`font "${family}" (${source}): ${detail}. Recovery: ${recovery}`);
    this.name = "FontAcquisitionError";
    this.code = code;
    this.family = family;
    this.source = source;
    this.cause = cause;
  }
}

let writeCounter = 0;
const inflight = new Map<string, Promise<AcquiredFontAsset>>();

export function fontCacheDir(options: FontProviderOptions = {}): string {
  const configured = options.cacheDir ?? process.env["SPIN_FONT_CACHE"];
  if (typeof configured === "string" && configured.trim() !== "") {
    return resolve(configured);
  }
  const xdg = process.env["XDG_CACHE_HOME"];
  const base =
    typeof xdg === "string" && xdg.trim() !== "" ? xdg : join(homedir(), ".cache");
  return join(base, "spin", "fonts", "v1");
}

export function fontSourceLabel(source: ManagedFontDeclaration["source"]): string {
  return `fontsource/${source.id}@${source.release}/${source.file}`;
}

export function fontSourceUrl(
  source: ManagedFontDeclaration["source"],
  baseUrl: string = DEFAULT_FONT_PROVIDER_BASE,
): string {
  const variable = source.axes !== undefined && source.axes.length > 0;
  return `${baseUrl.replace(/\/+$/, "")}/${source.id}${variable ? ":vf" : ""}@${source.release}/${source.file}`;
}

export function fontIntegrityFor(bytes: Uint8Array): string {
  return `sha256-${createHash("sha256").update(bytes).digest("base64")}`;
}

function digestHex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function assertSource(font: ManagedFontDeclaration): void {
  const source = font.source;
  const label = fontSourceLabel(source);
  const invalid = (detail: string): FontAcquisitionError =>
    new FontAcquisitionError(
      "invalid",
      font.family,
      label,
      detail,
      "declare a pinned Fontsource face with id, exact release, file, subset and sha256 integrity",
    );
  if (source.provider !== "fontsource") throw invalid(`unknown provider "${String(source.provider)}"`);
  if (!SAFE_ID.test(source.id)) throw invalid(`invalid font id "${source.id}"`);
  if (!SAFE_RELEASE.test(source.release)) throw invalid(`invalid release "${source.release}"`);
  if (!SAFE_FILE.test(source.file)) throw invalid(`invalid file "${source.file}"`);
  if (!SAFE_INTEGRITY.test(source.integrity)) throw invalid("invalid integrity digest");
}

function cachePathFor(font: ManagedFontDeclaration, baseDir: string): string {
  const { id, release, file } = font.source;
  return join(baseDir, "fontsource", id, release, file);
}

async function readCached(path: string): Promise<Uint8Array | null> {
  try {
    return new Uint8Array(await readFile(path));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return null;
    throw error;
  }
}

async function readBounded(
  response: Response,
  maxBytes: number,
  fail: (code: FontAcquisitionCode, detail: string, recovery: string) => Error,
): Promise<Uint8Array> {
  const lengthHeader = response.headers.get("content-length");
  if (lengthHeader !== null) {
    const declared = Number(lengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw fail(
        "size",
        `provider file declares ${declared} bytes, above the ${maxBytes}-byte limit`,
        "verify the pinned font descriptor",
      );
    }
  }
  if (response.body === null) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) {
      throw fail("size", `provider file exceeds the ${maxBytes}-byte limit`, "verify the pinned font descriptor");
    }
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw fail("size", `provider file exceeds the ${maxBytes}-byte limit`, "verify the pinned font descriptor");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function writeAtomic(path: string, bytes: Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.tmp-${process.pid}-${++writeCounter}`;
  try {
    await writeFile(temp, bytes);
    await rename(temp, path);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

function assetDirFor(baseDir: string): string {
  return join(baseDir, "assets");
}

export function fontAssetFileName(fileName: string): boolean {
  return /^[0-9a-f]{64}\.woff2$/.test(fileName);
}

export function fontAssetFilePath(
  fileName: string,
  options: FontProviderOptions = {},
): string | null {
  if (!fontAssetFileName(fileName)) return null;
  return join(assetDirFor(fontCacheDir(options)), fileName);
}

export async function readFontAssetBytes(
  fileName: string,
  options: FontProviderOptions = {},
): Promise<Uint8Array | null> {
  if (!fontAssetFileName(fileName)) return null;
  const path = join(assetDirFor(fontCacheDir(options)), fileName);
  const bytes = await readCached(path);
  if (bytes === null) return null;
  return `${digestHex(bytes)}.woff2` === fileName ? bytes : null;
}

function assetOf(
  font: ManagedFontDeclaration,
  bytes: Uint8Array,
  cachePath: string,
): AcquiredFontAsset {
  const digest = digestHex(bytes);
  return {
    key: managedFontKey(font),
    fileName: `${digest}.woff2`,
    digest,
    bytes,
    integrity: font.source.integrity,
    cachePath,
  };
}

async function acquireUncoalesced(
  font: ManagedFontDeclaration,
  options: FontProviderOptions,
): Promise<AcquiredFontAsset> {
  assertSource(font);
  const label = fontSourceLabel(font.source);
  const baseDir = fontCacheDir(options);
  const cachePath = cachePathFor(font, baseDir);
  const fail = (
    code: FontAcquisitionCode,
    detail: string,
    recovery: string,
    cause?: unknown,
  ): FontAcquisitionError =>
    new FontAcquisitionError(code, font.family, label, detail, recovery, cause);

  const cached = await readCached(cachePath);
  let cachedCorrupt = false;
  if (cached !== null) {
    if (fontIntegrityFor(cached) === font.source.integrity) {
      const asset = assetOf(font, cached, cachePath);
      try {
        await writeAtomic(join(assetDirFor(baseDir), asset.fileName), cached);
      } catch {
        // best-effort preview copy
      }
      return asset;
    }
    cachedCorrupt = true;
  }

  const base =
    options.providerBaseUrl ??
    process.env["SPIN_FONT_PROVIDER_URL"] ??
    DEFAULT_FONT_PROVIDER_BASE;
  const url = fontSourceUrl(font.source, base);
  const fetcher = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetcher(url, {
      signal: controller.signal,
      headers: { accept: "font/woff2,*/*;q=0.8" },
    });
  } catch (error) {
    clearTimeout(timer);
    const aborted = (error as { name?: string } | undefined)?.name === "AbortError";
    const detail = cachedCorrupt
      ? `cached file ${cachePath} failed integrity and the provider could not be reached`
      : aborted
        ? `provider request timed out after ${timeoutMs}ms`
        : "provider request failed (offline or unreachable)";
    const recovery = cachedCorrupt
      ? `delete ${cachePath} to re-download, or restore a clean cache (${baseDir})`
      : `connect to the provider once or restore the font cache at ${baseDir}`;
    throw fail(cachedCorrupt ? "integrity" : "offline", detail, recovery, error);
  }
  clearTimeout(timer);

  if (!response.ok) {
    const detail = cachedCorrupt
      ? `cached file ${cachePath} failed integrity and the provider answered HTTP ${response.status}`
      : `provider answered HTTP ${response.status} for ${url}`;
    const recovery = cachedCorrupt
      ? `delete ${cachePath} to re-download, or restore a clean cache (${baseDir})`
      : "verify the pinned release and file exist at the provider, or restore the font cache";
    throw fail(cachedCorrupt ? "integrity" : "http", detail, recovery);
  }

  let bytes: Uint8Array;
  try {
    bytes = await readBounded(response, maxBytes, fail);
  } catch (error) {
    if (error instanceof FontAcquisitionError) throw error;
    throw fail("offline", "provider response could not be read", `retry or restore the cache at ${baseDir}`, error);
  }

  const actual = fontIntegrityFor(bytes);
  if (actual !== font.source.integrity) {
    throw fail(
      "integrity",
      `downloaded bytes have integrity ${actual}, expected ${font.source.integrity}`,
      `do not use this file; verify the pinned provider release or restore the cache at ${baseDir}`,
    );
  }

  try {
    await writeAtomic(cachePath, bytes);
    const digest = digestHex(bytes);
    await writeAtomic(join(assetDirFor(baseDir), `${digest}.woff2`), bytes);
  } catch (error) {
    throw fail(
      "offline",
      `verified bytes could not be cached at ${cachePath}`,
      `make the cache directory writable or set SPIN_FONT_CACHE to a writable path`,
      error,
    );
  }
  return assetOf(font, bytes, cachePath);
}

export async function acquireFontAsset(
  font: ManagedFontDeclaration,
  options: FontProviderOptions = {},
): Promise<AcquiredFontAsset> {
  const baseDir = fontCacheDir(options);
  const coalesceKey = `${baseDir}\0${managedFontKey(font)}\0${font.source.integrity}`;
  const pending = inflight.get(coalesceKey);
  if (pending !== undefined) return pending;
  const work = acquireUncoalesced(font, options).finally(() => {
    inflight.delete(coalesceKey);
  });
  inflight.set(coalesceKey, work);
  return work;
}

export async function acquireFontAssets(
  fonts: readonly ManagedFontDeclaration[],
  options: FontProviderOptions = {},
): Promise<readonly AcquiredFontAsset[]> {
  const seen = new Set<string>();
  const unique: ManagedFontDeclaration[] = [];
  for (const font of fonts) {
    const key = managedFontKey(font);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(font);
  }
  return Promise.all(unique.map((font) => acquireFontAsset(font, options)));
}

function metadataBaseOf(options: FontProviderOptions): string {
  const base =
    options.metadataBaseUrl ??
    process.env["SPIN_FONT_METADATA_URL"] ??
    DEFAULT_FONT_METADATA_BASE;
  return base.replace(/\/+$/, "");
}

function providerBaseOf(options: FontProviderOptions): string {
  return (
    options.providerBaseUrl ??
    process.env["SPIN_FONT_PROVIDER_URL"] ??
    DEFAULT_FONT_PROVIDER_BASE
  );
}

async function fetchJson(
  url: string,
  options: FontProviderOptions,
  label: string,
): Promise<unknown> {
  const fetcher = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetcher(url, {
        signal: controller.signal,
        headers: { accept: "application/json" },
      });
    } catch (error) {
      const aborted = (error as { name?: string } | undefined)?.name === "AbortError";
      throw new Error(
        `${label} could not be reached${aborted ? ` within ${timeoutMs}ms` : ""}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
    if (!response.ok) {
      throw new Error(`${label} answered HTTP ${response.status} for ${url}`);
    }
    const bytes = await readBounded(
      response,
      maxBytes,
      (_code, detail) => new Error(`${label}: ${detail}`),
    );
    try {
      return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    } catch {
      throw new Error(`${label} returned invalid JSON`);
    }
  } finally {
    clearTimeout(timer);
  }
}

async function loadFontMetadata(
  id: string,
  options: FontProviderOptions,
): Promise<FontMetadataValue> {
  if (!SAFE_ID.test(id)) throw new Error(`invalid font id "${id}"`);
  const base = metadataBaseOf(options);
  const key = `${base}/${id}`;
  const cached = metadataCache.get(key);
  if (cached !== undefined) return cached;
  const pending = metadataInflight.get(key);
  if (pending !== undefined) return pending;
  const work = (async (): Promise<FontMetadataValue> => {
    const raw = await fetchJson(`${base}/${id}`, options, `font metadata for "${id}"`);
    const parsed = v.safeParse(FontMetadata, raw);
    if (!parsed.success) {
      throw new Error(
        `font metadata for "${id}" is not a supported Fontsource record: ${
          parsed.issues[0]?.message ?? "invalid shape"
        }`,
      );
    }
    const metadata = parsed.output;
    if (!SAFE_ID.test(metadata.id)) {
      throw new Error(`font metadata for "${id}" has an unsafe id "${metadata.id}"`);
    }
    if (!SAFE_RELEASE.test(metadata.npmVersion)) {
      throw new Error(
        `font metadata for "${id}" has no pinned distribution release (got "${metadata.npmVersion}")`,
      );
    }
    metadataCache.set(key, metadata);
    return metadata;
  })().finally(() => {
    metadataInflight.delete(key);
  });
  metadataInflight.set(key, work);
  return work;
}

export async function loadFontCatalogue(
  options: FontProviderOptions = {},
): Promise<FontCatalogueResult> {
  const base = metadataBaseOf(options);
  const cached = catalogueCache.get(base);
  if (cached !== undefined) return { entries: cached, error: null };
  const pending = catalogueInflight.get(base);
  if (pending !== undefined) return pending;
  const work = (async (): Promise<FontCatalogueResult> => {
    try {
      const raw = await fetchJson(base, options, "font catalogue");
      if (!Array.isArray(raw)) {
        return { entries: [], error: "font catalogue returned an unexpected shape" };
      }
      const entries: FontCatalogueEntry[] = [];
      for (const item of raw) {
        const parsed = v.safeParse(CatalogueListEntry, item);
        if (!parsed.success) continue;
        entries.push({
          id: parsed.output.id,
          family: parsed.output.family,
          subsets: [...parsed.output.subsets],
          weights: [...parsed.output.weights],
          styles: [...parsed.output.styles],
          variable: parsed.output.variable,
          category: parsed.output.category,
          license: parsed.output.license ?? "",
        });
      }
      catalogueCache.set(base, entries);
      return { entries, error: null };
    } catch (error) {
      return {
        entries: [],
        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      catalogueInflight.delete(base);
    }
  })();
  catalogueInflight.set(base, work);
  return work;
}

async function fetchProviderFontFile(
  family: string,
  label: string,
  url: string,
  options: FontProviderOptions,
): Promise<Uint8Array> {
  const fetcher = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetcher(url, {
        signal: controller.signal,
        headers: { accept: "font/woff2,*/*;q=0.8" },
      });
    } catch (error) {
      const aborted = (error as { name?: string } | undefined)?.name === "AbortError";
      throw new FontAcquisitionError(
        "offline",
        family,
        label,
        aborted
          ? `provider request timed out after ${timeoutMs}ms`
          : "provider request failed (offline or unreachable)",
        "connect to the provider once or restore the font cache",
        error,
      );
    }
    if (!response.ok) {
      throw new FontAcquisitionError(
        "http",
        family,
        label,
        `provider answered HTTP ${response.status} for ${url}`,
        "verify the pinned release and file exist at the provider, or restore the font cache",
      );
    }
    return await readBounded(
      response,
      maxBytes,
      (code, detail, recovery) =>
        new FontAcquisitionError(code, family, label, detail, recovery),
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveFontFace(
  selection: FontFaceSelection,
  options: FontProviderOptions = {},
): Promise<ManagedFontDeclaration> {
  const metadata = await loadFontMetadata(selection.id, options);
  if (!metadata.subsets.includes("latin") && metadata.subsets.length === 0) {
    throw new Error(`font "${metadata.family}" publishes no subsets`);
  }
  const subset =
    selection.subset ??
    (metadata.subsets.includes("latin")
      ? "latin"
      : metadata.defSubset !== undefined && metadata.subsets.includes(metadata.defSubset)
        ? metadata.defSubset
        : metadata.subsets[0]);
  if (subset === undefined || !metadata.subsets.includes(subset)) {
    throw new Error(
      `font "${metadata.family}" has no subset "${subset}" — available: ${metadata.subsets.join(", ")}`,
    );
  }
  if (!SAFE_SUBSET.test(subset)) {
    throw new Error(`font "${metadata.family}" metadata has an unsafe subset "${subset}"`);
  }
  const style =
    selection.style ??
    (metadata.styles.includes("normal") ? "normal" : metadata.styles[0]);
  if (style === undefined || !metadata.styles.includes(style)) {
    throw new Error(
      `font "${metadata.family}" has no style "${style}" — available: ${metadata.styles.join(", ")}`,
    );
  }
  if (!SAFE_STYLE.test(style)) {
    throw new Error(`font "${metadata.family}" metadata has an unsafe style "${style}"`);
  }
  const weights = [...metadata.weights].filter((weight) => Number.isFinite(weight)).sort((a, b) => a - b);
  if (weights.length === 0) {
    throw new Error(`font "${metadata.family}" publishes no weights`);
  }
  let weight: string;
  let file: string;
  let axes: string[] | undefined;
  if (metadata.variable) {
    const min = weights[0]!;
    const max = weights[weights.length - 1]!;
    if (selection.weight !== undefined && (selection.weight < min || selection.weight > max)) {
      throw new Error(
        `font "${metadata.family}" variable weight range is ${min}–${max}; got ${selection.weight}`,
      );
    }
    weight = min === max ? String(min) : `${min} ${max}`;
    axes = ["wght"];
    file = `${subset}-wght-${style}.woff2`;
  } else {
    const target = selection.weight ?? (weights.includes(400) ? 400 : weights[0]!);
    if (!weights.includes(target)) {
      throw new Error(
        `font "${metadata.family}" has no weight ${target} — available: ${weights.join(", ")}`,
      );
    }
    weight = String(target);
    file = `${subset}-${target}-${style}.woff2`;
  }
  if (!SAFE_FILE.test(file)) {
    throw new Error(`font "${metadata.family}" metadata produced an unsafe file "${file}"`);
  }
  const base = metadataBaseOf(options);
  const provisional: ManagedFontDeclaration["source"] = {
    provider: "fontsource",
    id: metadata.id,
    release: metadata.npmVersion,
    subset,
    ...(axes === undefined ? {} : { axes }),
    file,
    integrity: "sha256-",
    license: { spdx: metadata.license, source: `${base}/${metadata.id}` },
  };
  const label = fontSourceLabel(provisional);
  const url = fontSourceUrl(provisional, providerBaseOf(options));
  const bytes = await fetchProviderFontFile(metadata.family, label, url, options);
  const source: ManagedFontDeclaration["source"] = {
    ...provisional,
    integrity: fontIntegrityFor(bytes),
  };
  const declaration: ManagedFontDeclaration = {
    family: metadata.family,
    weight,
    style,
    display: selection.display ?? "swap",
    ...(metadata.unicodeRange[subset] === undefined
      ? {}
      : { unicodeRange: metadata.unicodeRange[subset] }),
    source,
  };
  const cachePath = cachePathFor(declaration, fontCacheDir(options));
  try {
    await writeAtomic(cachePath, bytes);
    await writeAtomic(
      join(assetDirFor(fontCacheDir(options)), `${digestHex(bytes)}.woff2`),
      bytes,
    );
  } catch (error) {
    throw new FontAcquisitionError(
      "offline",
      metadata.family,
      label,
      `verified bytes could not be cached at ${cachePath}`,
      "make the cache directory writable or set SPIN_FONT_CACHE to a writable path",
      error,
    );
  }
  return declaration;
}
