/**
 * Font faces a theme can spend: managed catalogue sources or explicit raw CSS.
 * A legacy stack-string token value keeps working as-is; the stack is derived
 * output, never stored.
 */

import { fontIntegrityDigestHex } from "@spinjs/theme/base";
import { spinRpc } from "./rpc.ts";

/** Absolute base URL where the host's content-hashed font assets live. */
export function assetBaseUrl(): string {
  const origin = location.origin === "null" ? new URL(location.href).origin : location.origin;
  return `${origin}/`;
}

/** The catalogue's own shape, as much of it as is used. */
export interface CatalogFont {
  readonly id: string;
  readonly family: string;
  readonly subsets: readonly string[];
  readonly weights: readonly number[];
  readonly styles: readonly string[];
  readonly variable: boolean;
  readonly category: string;
}

/** Remove surrounding quotes from a family name. */
function unquote(name: string): string {
  return name.replace(/^["']|["']$/g, "");
}

/** The first family in a stack, without its quotes. */
export function firstFamily(stack: string): string {
  const first = stack.split(",")[0]?.trim() ?? "";
  return unquote(first);
}

const SYSTEM_FAMILIES = new Set([
  "system-ui",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
  "sans-serif",
  "serif",
  "monospace",
  "inherit",
]);

/** A family worth querying in the catalogue; aliases and system stacks are not. */
export function catalogQueryForFamily(raw: string): string | null {
  const first = firstFamily(raw);
  if (first === "" || /^\{[^}]+\}$/.test(first) || SYSTEM_FAMILIES.has(first.toLowerCase())) {
    return null;
  }
  return first;
}

/** Generic fallback stack for a catalogue category. */
export function fallbackFor(category: string): string {
  const kind = (typeof category === "string" ? category : "").toLowerCase();
  return kind.includes("mono")
    ? "ui-monospace, monospace"
    : kind === "serif" || kind === "slab-serif"
    ? "Georgia, serif"
    : "ui-sans-serif, system-ui, sans-serif";
}

export interface ManagedFontSource {
  readonly provider: "fontsource";
  readonly id: string;
  readonly release: string;
  readonly subset: string;
  readonly axes?: readonly string[];
  readonly file: string;
  readonly integrity: string;
  readonly license: { readonly spdx: string; readonly source: string };
}

export interface RawFontDeclaration {
  readonly family: string;
  readonly src: string;
  readonly weight?: string;
  readonly style?: string;
  readonly display?: string;
  readonly unicodeRange?: string;
}

export interface ManagedFontDeclaration {
  readonly family: string;
  readonly weight?: string;
  readonly style?: string;
  readonly display?: string;
  readonly unicodeRange?: string;
  readonly source: ManagedFontSource;
}

export type SpinFontDeclaration = RawFontDeclaration | ManagedFontDeclaration;

export function isManagedFontDeclaration(
  font: SpinFontDeclaration,
): font is ManagedFontDeclaration {
  return "source" in font && font.source !== undefined;
}

export function fontFaceKey(font: SpinFontDeclaration): string {
  const subset = isManagedFontDeclaration(font)
    ? font.source.subset
    : (font.unicodeRange ?? "");
  return `${font.family}\0${font.weight ?? "400"}\0${font.style ?? "normal"}\0${subset}`;
}

function cssString(value: string): string {
  return value.replace(/["\\\n\r]/g, (char) => `\\${char}`);
}

function safeScope(scope: string): string {
  const slug = scope.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return slug === "" ? "theme" : slug;
}

/** Theme-local family alias so another theme's global face cannot satisfy this card. */
export function scopedFamilyName(family: string, scope: string): string {
  return `${family}__spin_${safeScope(scope)}`;
}

/** Rewrite a stack's first family to its theme-local alias when the theme declares it. */
export function scopedFontStack(
  stack: string,
  faces: readonly SpinFontDeclaration[],
  scope: string,
): string {
  const first = firstFamily(stack);
  if (first === "" || !faces.some((face) => face.family === first)) return stack;
  const comma = stack.indexOf(",");
  const rest = comma === -1 ? "" : stack.slice(comma);
  return `"${cssString(scopedFamilyName(first, scope))}"${rest}`;
}

/** Resolve a managed face to the host's content-hashed asset URL. */
export function managedFontUrl(font: ManagedFontDeclaration, base: string): string | undefined {
  const digest = fontIntegrityDigestHex(font.source.integrity);
  if (digest === null) return undefined;
  const prefix = base.endsWith("/") ? base : `${base}/`;
  return `${prefix}spin-fonts/${digest}.woff2`;
}

/** One `@font-face` declaration, or undefined when a managed source cannot resolve. */
export function fontFaceCss(
  face: SpinFontDeclaration,
  options: { readonly baseUrl?: string; readonly scope?: string } = {},
): string | undefined {
  const family = options.scope === undefined
    ? face.family
    : scopedFamilyName(face.family, options.scope);
  let src: string;
  if (isManagedFontDeclaration(face)) {
    if (options.baseUrl === undefined) return undefined;
    const url = managedFontUrl(face, options.baseUrl);
    if (url === undefined) return undefined;
    src = `url("${cssString(url)}") format("woff2")`;
  } else {
    src = face.src;
  }
  return `@font-face { font-family: "${cssString(family)}"; src: ${src};${
    face.weight === undefined ? "" : ` font-weight: ${face.weight};`
  }${face.style === undefined ? "" : ` font-style: ${face.style};`} font-display: ${
    face.display ?? "swap"
  };${face.unicodeRange === undefined ? "" : ` unicode-range: ${face.unicodeRange};`} }`;
}

const previewedDraftFonts = new Set<string>();
const acquiredFaces = new Set<string>();

async function acquireManagedFace(face: SpinFontDeclaration): Promise<void> {
  if (!isManagedFontDeclaration(face)) return;
  const key = `${face.source.id}|${face.source.file}|${face.source.integrity}`;
  if (acquiredFaces.has(key)) return;
  acquiredFaces.add(key);
  const weight = face.weight !== undefined && /^\d+$/.test(face.weight.trim())
    ? Number(face.weight.trim())
    : undefined;
  try {
    await spinRpc("fonts/face", {
      id: face.source.id,
      ...(face.source.subset === undefined ? {} : { subset: face.source.subset }),
      ...(face.style === undefined ? {} : { style: face.style }),
      ...(weight === undefined ? {} : { weight }),
    });
  } catch {
    acquiredFaces.delete(key);
  }
}

export async function injectFontFaces(
  faces: readonly SpinFontDeclaration[],
  scope?: string,
): Promise<void> {
  if (typeof document === "undefined" || faces.length === 0) return;
  await Promise.all(faces.map(acquireManagedFace));
  const baseUrl = assetBaseUrl();
  for (const face of faces) {
    const css = fontFaceCss(face, {
      baseUrl,
      ...(scope === undefined ? {} : { scope }),
    });
    if (css === undefined) continue;
    const key = `${scope ?? ""}|${fontFaceKey(face)}|${css}`;
    if (previewedDraftFonts.has(key)) continue;
    previewedDraftFonts.add(key);
    const style = document.createElement("style");
    style.dataset.draftFont = face.family;
    style.textContent = css;
    document.head.appendChild(style);
  }
}

export function facesOf(text: string): readonly SpinFontDeclaration[] {
  try {
    const doc = JSON.parse(text) as {
      $extensions?: { spin?: { fonts?: unknown } };
    };
    if (typeof doc !== "object" || doc === null) return [];
    const fonts = doc.$extensions?.spin?.fonts;
    if (!Array.isArray(fonts)) return [];
    return fonts.filter((entry: unknown): entry is SpinFontDeclaration => {
      if (typeof entry !== "object" || entry === null) return false;
      const face = entry as Record<string, unknown>;
      if (typeof face["family"] !== "string") return false;
      if (typeof face["src"] === "string") return true;
      const source = face["source"];
      if (typeof source !== "object" || source === null) return false;
      const record = source as Record<string, unknown>;
      return record["provider"] === "fontsource" &&
        typeof record["id"] === "string" &&
        typeof record["release"] === "string" &&
        typeof record["subset"] === "string" &&
        typeof record["file"] === "string" &&
        typeof record["integrity"] === "string";
    });
  } catch {
    return [];
  }
}
