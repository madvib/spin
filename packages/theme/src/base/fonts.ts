/** Font loading: `@font-face` sources for the families a theme names. */

import * as v from "valibot";
import type { ValidationIssue } from "../pipeline/types.ts";
import { asRecord } from "../json.ts";

const DISPLAY_VALUES = ["auto", "block", "swap", "fallback", "optional"] as const;

const FONT_ID = /^[a-z0-9][a-z0-9-]*$/;
const RELEASE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SUBSET = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AXIS = /^[a-z0-9]+$/;
const FILE = /^[a-z0-9][a-z0-9.,-]*\.woff2$/;
const INTEGRITY = /^sha256-[A-Za-z0-9+/]+={0,2}$/;
const UNICODE_RANGE =
  /^U\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?(?:\s*,\s*U\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?)*$/;

const FontSource = v.object({
  provider: v.picklist(["fontsource"]),
  id: v.pipe(v.string(), v.regex(FONT_ID, "a font id is lowercase letters, digits, and dashes")),
  release: v.pipe(
    v.string(),
    v.regex(RELEASE, "a font release is an exact pinned version, never \"latest\""),
  ),
  subset: v.pipe(v.string(), v.regex(SUBSET, "a font subset is lowercase letters, digits, and dashes")),
  axes: v.optional(
    v.pipe(
      v.array(v.pipe(v.string(), v.regex(AXIS, "a font axis is lowercase letters and digits"))),
      v.minLength(1, "a variable font names at least one axis"),
    ),
  ),
  file: v.pipe(v.string(), v.regex(FILE, "a font file is a woff2 filename")),
  integrity: v.pipe(
    v.string(),
    v.regex(INTEGRITY, "a font needs a sha256 integrity digest"),
  ),
  license: v.object({
    spdx: v.pipe(v.string(), v.nonEmpty("a font names its license")),
    source: v.pipe(v.string(), v.nonEmpty("a font needs license provenance")),
  }),
});

const CommonEntries = {
  family: v.pipe(v.string(), v.nonEmpty("a font needs a family name")),
  weight: v.optional(v.pipe(v.string(), v.nonEmpty("a font weight cannot be empty"))),
  style: v.optional(v.pipe(v.string(), v.nonEmpty("a font style cannot be empty"))),
  display: v.optional(v.picklist(DISPLAY_VALUES)),
  unicodeRange: v.optional(
    v.pipe(v.string(), v.regex(UNICODE_RANGE, "a unicode range lists U+ ranges")),
  ),
};

const RawFont = v.object({
  ...CommonEntries,
  src: v.pipe(v.string(), v.nonEmpty("a font needs a source")),
});

const ManagedFont = v.object({
  ...CommonEntries,
  source: FontSource,
});

export const managedFontSchema = ManagedFont;

export type FontDisplay = (typeof DISPLAY_VALUES)[number];

export interface RawFontDeclaration {
  readonly family: string;
  readonly src: string;
  readonly weight?: string;
  readonly style?: string;
  readonly display?: FontDisplay;
  readonly unicodeRange?: string;
}

export interface ManagedFontSource {
  readonly provider: "fontsource";
  readonly id: string;
  readonly release: string;
  readonly subset: string;
  readonly axes?: string[];
  readonly file: string;
  readonly integrity: string;
  readonly license: { readonly spdx: string; readonly source: string };
}

export interface ManagedFontDeclaration {
  readonly family: string;
  readonly source: ManagedFontSource;
  readonly weight?: string;
  readonly style?: string;
  readonly display?: FontDisplay;
  readonly unicodeRange?: string;
}

export type FontDeclaration = RawFontDeclaration | ManagedFontDeclaration;

export interface FontResult {
  /** Declarations that parsed, in document order. */
  fonts: FontDeclaration[];
  /** One issue per declaration that did not, naming its index. */
  issues: ValidationIssue[];
}

export function isManagedFont(font: FontDeclaration): font is ManagedFontDeclaration {
  return "source" in font && font.source !== undefined;
}

/** Stable identity of a managed face's provider file, independent of role. */
export function managedFontKey(font: ManagedFontDeclaration): string {
  const { provider, id, release, file } = font.source;
  return `${provider}/${id}@${release}/${file}`;
}

/** The CSS placeholder a managed face carries until the host resolves its asset URL. */
export function managedFontPlaceholder(font: ManagedFontDeclaration): string {
  return `spin-font:${managedFontKey(font)}`;
}

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Decode a `sha256-<base64>` integrity digest to lowercase hex, or null when malformed. */
export function fontIntegrityDigestHex(integrity: string): string | null {
  if (!/^sha256-[A-Za-z0-9+/]+={0,2}$/.test(integrity)) return null;
  const body = integrity.slice("sha256-".length).replace(/=+$/, "");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of body) {
    const value = BASE64.indexOf(ch);
    if (value < 0) return null;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  if (bytes.length !== 32) return null;
  return bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Replace managed-face placeholders with the URLs a host resolved for them. */
export function replaceManagedFontUrls(
  css: string,
  fonts: Iterable<ManagedFontDeclaration>,
  urlFor: (font: ManagedFontDeclaration) => string | undefined,
): string {
  let out = css;
  for (const font of fonts) {
    const url = urlFor(font);
    if (url === undefined) continue;
    out = out.replaceAll(managedFontPlaceholder(font), cssString(url));
  }
  return out;
}

function issuePath(index: number, segments: readonly (string | number)[]): string {
  const suffix = segments.length === 0 ? "" : `.${segments.join(".")}`;
  return `$extensions.spin.fonts[${index}]${suffix}`;
}

function issuesOf(index: number, issues: readonly v.BaseIssue<unknown>[]): ValidationIssue[] {
  return issues.map((issue) => {
    const segments =
      issue.path?.map((segment) =>
        typeof segment === "object" && segment !== null
          ? String(segment.key)
          : String(segment)
      ) ?? [];
    return {
      path: issuePath(index, segments),
      message: issue.message,
    };
  });
}

function staticWeightRange(weight: string | undefined): boolean {
  return weight !== undefined && /\s/.test(weight.trim());
}

/** The declared fonts, plus what was wrong with the ones that were not. */
export function readFonts(doc: Record<string, unknown>): FontResult {
  const declared = asRecord(asRecord(doc)?.["$extensions"])?.["spin"];
  const fontList = asRecord(declared)?.["fonts"];
  if (!Array.isArray(fontList)) return { fonts: [], issues: [] };

  const result: FontResult = { fonts: [], issues: [] };
  for (const [index, entry] of fontList.entries()) {
    const record = asRecord(entry);
    if (record !== undefined && record["src"] !== undefined && record["source"] !== undefined) {
      result.issues.push({
        path: issuePath(index, ["source"]),
        message: "declare either src or source, not both",
      });
      continue;
    }
    if (record !== undefined && record["source"] !== undefined) {
      const parsed = v.safeParse(ManagedFont, entry);
      if (!parsed.success) {
        result.issues.push(...issuesOf(index, parsed.issues));
        continue;
      }
      const font = parsed.output as ManagedFontDeclaration;
      if (font.source.axes === undefined && staticWeightRange(font.weight)) {
        result.issues.push({
          path: issuePath(index, ["weight"]),
          message: "a static font file cannot declare a weight range; declare axes for a variable face",
        });
        continue;
      }
      result.fonts.push({
        family: font.family,
        weight: font.weight,
        style: font.style,
        display: font.display,
        unicodeRange: font.unicodeRange,
        source: {
          provider: font.source.provider,
          id: font.source.id,
          release: font.source.release,
          subset: font.source.subset,
          ...(font.source.axes === undefined ? {} : { axes: [...font.source.axes] }),
          file: font.source.file,
          integrity: font.source.integrity,
          license: { ...font.source.license },
        },
      });
      continue;
    }
    const parsed = v.safeParse(RawFont, entry);
    if (!parsed.success) {
      result.issues.push(...issuesOf(index, parsed.issues));
      continue;
    }
    const font = parsed.output as RawFontDeclaration;
    result.fonts.push({
      family: font.family,
      src: font.src,
      weight: font.weight,
      style: font.style,
      display: font.display,
      unicodeRange: font.unicodeRange,
    });
  }
  return result;
}

export interface FontFaceOptions {
  /** Resolve a managed face to a browser URL; absent, the placeholder stays. */
  readonly url?: (font: ManagedFontDeclaration) => string | undefined;
}

function cssString(value: string): string {
  return value.replace(/["\\\n\r]/g, (ch) => `\\${ch}`);
}

export function fontFaces(result: FontResult, options: FontFaceOptions = {}): string {
  const seen = new Set<string>();
  const blocks: string[] = [];
  for (const font of result.fonts) {
    const subset = isManagedFont(font) ? font.source.subset : "";
    const face = `${font.family}\0${font.weight ?? "400"}\0${font.style ?? "normal"}\0${
      font.unicodeRange ?? ""
    }\0${subset}`;
    if (seen.has(face)) continue;
    seen.add(face);
    const src = isManagedFont(font)
      ? `url("${cssString(options.url?.(font) ?? managedFontPlaceholder(font))}") format("woff2")`
      : font.src;
    const display = isManagedFont(font) ? (font.display ?? "swap") : font.display;
    blocks.push([
      "@font-face {",
      `  font-family: "${cssString(font.family)}";`,
      `  src: ${src};`,
      ...(font.weight !== undefined ? [`  font-weight: ${font.weight};`] : []),
      ...(font.style !== undefined ? [`  font-style: ${font.style};`] : []),
      ...(display !== undefined ? [`  font-display: ${display};`] : []),
      ...(font.unicodeRange !== undefined ? [`  unicode-range: ${font.unicodeRange};`] : []),
      "}",
    ].join("\n"));
  }
  return blocks.join("\n\n");
}
