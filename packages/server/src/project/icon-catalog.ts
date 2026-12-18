/**
 * Installed iconify catalogue: pure lookups over the bundled collection
 * data. Node-free so browser bundles (the Vent sandbox) can include it.
 */

import carbonInfo from "@iconify-json/carbon/info.json" with { type: "json" };
import carbonSet from "@iconify-json/carbon/icons.json" with { type: "json" };
import lucideInfo from "@iconify-json/lucide/info.json" with { type: "json" };
import lucideSet from "@iconify-json/lucide/icons.json" with { type: "json" };
import materialSymbolsInfo from "@iconify-json/material-symbols/info.json" with {
  type: "json",
};
import materialSymbolsSet from "@iconify-json/material-symbols/icons.json" with {
  type: "json",
};
import phInfo from "@iconify-json/ph/info.json" with { type: "json" };
import phSet from "@iconify-json/ph/icons.json" with { type: "json" };
import tablerInfo from "@iconify-json/tabler/info.json" with { type: "json" };
import tablerSet from "@iconify-json/tabler/icons.json" with { type: "json" };

/** One glyph: the markup, and the box the markup was drawn in. */
export interface IconBody {
  body: string;
  width: number;
  height: number;
}

/** The part of an iconify collection the studio reads. */
interface IconifyGlyph {
  body?: string;
  width?: number;
  height?: number;
  /** A hidden glyph exists but is not offered; iconify keeps it out of the list. */
  hidden?: boolean;
  /** An alias draws its parent, with whatever fields it restates on top. */
  parent?: string;
}

/** The part of an iconify collection file the studio reads. */
interface IconifySet extends IconifyGlyph {
  readonly prefix: string;
  readonly icons: Record<string, IconifyGlyph>;
  readonly aliases: Record<string, IconifyGlyph>;
}

/** The part of an iconify collection's info file the studio reads. */
interface IconifyInfo {
  readonly prefix?: string;
  readonly name?: string;
  readonly author?: { readonly name?: string; readonly url?: string };
  readonly license?: { readonly title?: string; readonly spdx?: string };
}

/** Installed collections and their info files, in picker order. */
const INSTALLED: readonly IconifySet[] = [
  lucideSet,
  materialSymbolsSet,
  tablerSet,
  carbonSet,
  phSet,
].map((set) => set as unknown as IconifySet);

const INSTALLED_INFO: readonly IconifyInfo[] = [
  lucideInfo,
  materialSymbolsInfo,
  tablerInfo,
  carbonInfo,
  phInfo,
].map((info) => info as unknown as IconifyInfo);

/** A collection, as the studio sees it: every offered name, and each glyph. */
export interface Collection {
  readonly prefix: string;
  readonly names: readonly string[];
  readonly glyphs: ReadonlyMap<string, IconBody>;
  /** The collection's own name, as iconify states it. */
  readonly title: string;
  /** Who made it. */
  readonly author: string | null;
  /** The licence it is under. */
  readonly license: string | null;
}

/**
 * Collections built once per host; aliases merged with their parent here,
 * so `body` for an alias is a map hit.
 */
let cached: readonly Collection[] | undefined;

/** Installed set prefixes, for validation. */
export function installedIconSets(): readonly string[] {
  return collections().map((collection) => collection.prefix);
}

/** Glyph markup for an installed set, or undefined when either is unknown. */
export function iconGlyph(set: string, name: string): IconBody | undefined {
  return collections().find((collection) => collection.prefix === set)?.glyphs.get(name);
}

export function collections(): readonly Collection[] {
  if (cached !== undefined) return cached;
  cached = INSTALLED.map(buildCollection).filter(
    (collection): collection is Collection => collection !== undefined,
  );
  return cached;
}

/** One collection: its name, its offered names, and what each one draws. */
function buildCollection(set: IconifySet): Collection | undefined {
  if (typeof set.prefix !== "string" || set.icons === undefined) {
    return undefined;
  }
  const glyphs = new Map<string, IconBody>();
  const names: string[] = [];
  for (const [name, icon] of Object.entries(set.icons)) {
    if (icon.hidden === true) continue;
    const glyph = dimension(icon, set);
    if (glyph === undefined) continue;
    glyphs.set(name, glyph);
    names.push(name);
  }
  for (const [name, alias] of Object.entries(set.aliases ?? {})) {
    if (alias.hidden === true) continue;
    const parent = alias.parent !== undefined
      ? set.icons[alias.parent]
      : undefined;
    if (parent === undefined || parent.hidden === true) continue;
    const glyph = dimension({
      body: alias.body ?? parent.body,
      width: alias.width ?? parent.width,
      height: alias.height ?? parent.height,
    }, set);
    if (glyph === undefined) continue;
    glyphs.set(name, glyph);
    names.push(name);
  }
  names.sort();
  const info = INSTALLED_INFO.find((entry) => entry.prefix === set.prefix);
  return {
    prefix: set.prefix,
    names,
    glyphs,
    title: info?.name ?? set.prefix,
    author: info?.author?.name ?? null,
    license: info?.license?.title ?? null,
  };
}

/** Iconify's fallback box size when neither glyph nor set states one. */
const DEFAULT_GLYPH_SIZE = 16;

/** A glyph's box: its own size, then the collection's, then the default. */
function dimension(
  glyph: IconifyGlyph,
  set: IconifySet,
): IconBody | undefined {
  if (glyph.body === undefined) return undefined;
  return {
    body: glyph.body,
    width: glyph.width ?? set.width ?? DEFAULT_GLYPH_SIZE,
    height: glyph.height ?? set.height ?? DEFAULT_GLYPH_SIZE,
  };
}
