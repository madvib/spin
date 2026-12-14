/** Per-language type pairings, read from the shipped theme files. */

import type { ThemeDocument } from "../pipeline/types.ts";
import { asRecord } from "../json.ts";
import { designLanguages } from "../languages/index.ts";

/** One curated pairing: the faces a design language suggests. */
export interface TypeSuggestion {
  /** The design language this pairing belongs to. */
  readonly language: string;
  /** The display face: headings, titles, the largest statements. */
  readonly display: string;
  /** The body face: prose, UI, everything else. */
  readonly body: string;
  /** The mono face: code, identifiers, tabular figures. */
  readonly mono: string;
  /** The scale ratio over the base ladder. Editorial's ladder runs larger. */
  readonly ratio: number;
}

function faceOf(document: ThemeDocument, path: string): string | undefined {
  let node: unknown = document;
  for (const segment of path.split(".")) {
    const record = asRecord(node);
    if (record === undefined) return undefined;
    node = record[segment];
  }
  const leaf = asRecord(node)?.["$value"];
  return typeof leaf === "string" ? leaf : undefined;
}

const SYSTEM_SANS = "system-ui, sans-serif";
const SYSTEM_MONO = "ui-monospace, monospace";

function displayOf(document: ThemeDocument): string {
  return faceOf(document, "font.family.heading") ?? faceOf(document, "font.family.sans") ?? SYSTEM_SANS;
}

function bodyOf(document: ThemeDocument): string {
  return faceOf(document, "font.family.sans") ?? SYSTEM_SANS;
}

function monoOf(document: ThemeDocument): string {
  return faceOf(document, "font.family.mono") ?? SYSTEM_MONO;
}

/** The scale ratio the language's own ladder implies, against the base 1.5 step. */
function ratioOf(language: string): number {
  return language === "editorial" ? 1.333 : 1.25;
}

/** The curated pairings, one per design language. */
export function typeSuggestions(): readonly TypeSuggestion[] {
  return Object.entries(designLanguages).map(([language, document]) => ({
    language,
    display: displayOf(document),
    body: bodyOf(document),
    mono: monoOf(document),
    ratio: ratioOf(language),
  }));
}

/**
 * The faces one suggestion states, as the sparse `font.family.*` overrides
 * the brand owns: display, body, and mono leaves only.
 */
export function suggestionFaces(suggestion: TypeSuggestion): Record<string, { $value: string }> {
  return {
    sans: { $value: suggestion.body },
    heading: { $value: suggestion.display },
    body: { $value: suggestion.body },
    mono: { $value: suggestion.mono },
  };
}
