/** Shipped design languages layered over the base reference contract. */

import { baseDocument } from "../base-document.ts";
import { themeGroups } from "../contract/groups.ts";
import { expandExtends } from "../extends.ts";
import type { ThemeDocument } from "../pipeline/types.ts";
import cyberpunk from "./cyberpunk.json" with { type: "json" };
import editorial from "./editorial.json" with { type: "json" };
import glassmorphic from "./glassmorphic.json" with { type: "json" };
import material from "./material.json" with { type: "json" };
import minimal from "./minimal.json" with { type: "json" };
import neobrutalist from "./neobrutalist.json" with { type: "json" };
import neumorphic from "./neumorphic.json" with { type: "json" };

export { baseDocument };

function language(doc: unknown): ThemeDocument {
  return expandExtends(doc as ThemeDocument, { base: baseDocument });
}

const languageDocs = [
  ["minimal", minimal],
  ["material", material],
  ["neobrutalist", neobrutalist],
  ["neumorphic", neumorphic],
  ["editorial", editorial],
  ["glassmorphic", glassmorphic],
  ["cyberpunk", cyberpunk],
] as const;

export type DesignLanguageName = (typeof languageDocs)[number][0];

export const designLanguages: Record<DesignLanguageName, ThemeDocument> = Object.fromEntries(
  languageDocs.map(([name, doc]) => [name, language(doc)]),
) as Record<DesignLanguageName, ThemeDocument>;

export const minimalLanguage = designLanguages.minimal;
export const neobrutalistLanguage = designLanguages.neobrutalist;
export const materialLanguage = designLanguages.material;
export const editorialLanguage = designLanguages.editorial;
export const neumorphicLanguage = designLanguages.neumorphic;
export const glassmorphicLanguage = designLanguages.glassmorphic;
export const cyberpunkLanguage = designLanguages.cyberpunk;

export function isDesignLanguage(name: string): name is DesignLanguageName {
  return Object.hasOwn(designLanguages, name);
}

export function designLanguageGroups(): readonly string[] {
  return themeGroups(Object.values(designLanguages));
}
