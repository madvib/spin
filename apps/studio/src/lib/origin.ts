/**
 * Which layer states a leaf: walk top-down — tokens, reference, then the
 * design language — and the first layer stating the path owns it. Tuple
 * children inherit their composite's origin.
 */

import {
  designLanguages,
  isDesignLanguage,
  type DesignLanguageName,
} from "@spinjs/theme";

/** Where a leaf's value comes from. */
export type LeafOrigin = "language" | "tokens" | "reference" | "unknown";

/** Layer files as a brand report keys them. */
const TOKENS_FILE = "tokens.json";
const REFERENCE_FILE = "../reference.json";

/** Language a brand falls back to when its report names none. */
const DEFAULT_LANGUAGE: DesignLanguageName = "minimal";

/** The layers a brand report carries, keyed by relative file. */
export interface OriginLayers {
  readonly language: string;
  readonly tokens: Record<string, unknown> | undefined;
  readonly reference: Record<string, unknown> | undefined;
}

/** The walk's layers from a brand report; unknown report files are ignored. */
export function layersOf(
  layers: Record<string, unknown>,
  designLanguage: string | undefined,
): OriginLayers {
  const docOf = (value: unknown): Record<string, unknown> | undefined =>
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  return {
    language: designLanguage ?? DEFAULT_LANGUAGE,
    tokens: docOf(layers[TOKENS_FILE]),
    reference: docOf(layers[REFERENCE_FILE]),
  };
}
/** Whether a document states a dotted path. */
function states(doc: Record<string, unknown> | undefined, path: readonly string[]): boolean {
  if (doc === undefined) return false;
  let node: unknown = doc;
  for (const segment of path) {
    if (typeof node !== "object" || node === null) return false;
    node = (node as Record<string, unknown>)[segment];
    if (node === undefined) return false;
  }
  return true;
}

/** The design language document behind a brand, by its `$extends` name. */
function languageDoc(name: string): Record<string, unknown> | undefined {
  if (!isDesignLanguage(name)) return undefined;
  return designLanguages[name] as Record<string, unknown>;
}

/**
 * Which layer states a leaf. The walk climbs to the longest stated prefix,
 * so tuple children inherit their composite's origin.
 */
export function leafOrigin(path: readonly string[], layers: OriginLayers): LeafOrigin {
  const language = languageDoc(layers.language);
  for (let end = path.length; end > 0; end--) {
    const prefix = path.slice(0, end);
    if (states(layers.tokens, prefix)) return "tokens";
    if (states(layers.reference, prefix)) return "reference";
    if (states(language, prefix)) return "language";
  }
  return "unknown";
}

/** The file an origin names, for the chip's tooltip. */
export function originFile(
  origin: LeafOrigin,
  _path: readonly string[],
  layers: OriginLayers,
): string {
  if (origin === "language") return `${layers.language}.json`;
  if (origin === "tokens") return TOKENS_FILE;
  if (origin === "reference") return REFERENCE_FILE;
  return "the theme";
}

/** The chip's one word for an origin. */
export function originLabel(origin: LeafOrigin): string {
  if (origin === "language") return "language";
  if (origin === "tokens" || origin === "reference") return "brand";
  return "unknown";
}
