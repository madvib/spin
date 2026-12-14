/**
 * The icon catalogue and the project's saved icons, over RPC.
 *
 * The catalogue is fetched once per session; glyph bodies are fetched per
 * name and cached. Saved icons are not cached: the library changes while
 * the studio is open.
 */

import { spinClient } from "./client.ts";

/** One catalogue row: a collection, and a name inside it. */
export interface IconEntry {
  readonly collection: string;
  readonly name: string;
}

/** One glyph's inline SVG body, at the size it was drawn in. */
export interface IconGlyph {
  readonly body: string;
  readonly width: number;
  readonly height: number;
}

/** Where a saved icon came from; every member may be absent. */
export interface IconAttribution {
  readonly collection: string | null;
  readonly author: string | null;
  readonly license: string | null;
}

/** A saved icon the project holds. */
export interface SavedIcon {
  readonly name: string;
  readonly markup: string;
  readonly attribution: IconAttribution;
}

/** One installed collection, with who made it and under what licence. */
export interface IconCollection {
  readonly prefix: string;
  readonly name: string;
  readonly author: string | null;
  readonly license: string | null;
}

/** How many results a search offers. */
const RESULT_LIMIT = 48;

/** A loader whose first promise every later caller shares. */
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => (pending ??= load());
}

/** Every glyph name the installed collections ship, fetched once. */
export const loadIconCatalog = once(
  async (): Promise<readonly IconEntry[]> => {
    const client = await spinClient();
    const rows = await client.icons.catalog({});
    return rows.filter(
      (row): row is IconEntry =>
        typeof row?.collection === "string" && typeof row?.name === "string",
    );
  },
);

/** One glyph, as a promise, fetched once per name. */
const glyphs = new Map<string, Promise<IconGlyph | null>>();

export function loadIconGlyph(entry: IconEntry): Promise<IconGlyph | null> {
  if (typeof entry?.collection !== "string" || typeof entry?.name !== "string") {
    return Promise.resolve(null);
  }
  const key = `${entry.collection}/${entry.name}`;
  let glyph = glyphs.get(key);
  if (glyph === undefined) {
    glyph = (async () => {
      const client = await spinClient();
      return await client.icons.body({
        collection: entry.collection,
        name: entry.name,
      });
    })();
    glyphs.set(key, glyph);
  }
  return glyph;
}

/** The utility a glyph spends: `i-<collection>-<name>`. */
export function iconUtility(entry: IconEntry): string {
  return `i-${entry.collection}-${entry.name}`;
}

/**
 * Ranked substring search over the catalogue: a name that starts with the
 * query first, then a hyphenated word that does, then any other hit. Ties
 * break to the shorter name, then the earlier hit, then alphabetical, so
 * the same query always answers the same list.
 */
export function searchIcons(
  entries: readonly IconEntry[],
  query: string,
  limit: number = RESULT_LIMIT,
): readonly IconEntry[] {
  const rows = entries.filter(
    (entry): entry is IconEntry =>
      typeof entry?.name === "string" && typeof entry?.collection === "string",
  );
  const needle = query.trim().toLowerCase();
  if (needle === "") return rows.slice(0, limit);
  const hits: Array<{
    entry: IconEntry;
    tier: number;
    at: number;
  }> = [];
  for (const entry of rows) {
    const name = entry.name.toLowerCase();
    const at = name.indexOf(needle);
    if (at === -1) continue;
    const word = at === 0 || name[at - 1] === "-";
    hits.push({ entry, tier: at === 0 ? 0 : word ? 1 : 2, at });
  }
  hits.sort((a, b) =>
    a.tier - b.tier ||
    a.entry.name.length - b.entry.name.length ||
    a.at - b.at ||
    a.entry.name.localeCompare(b.entry.name) ||
    a.entry.collection.localeCompare(b.entry.collection)
  );
  return hits.slice(0, limit).map((hit) => hit.entry);
}

/** The collections the catalogue carries, in the order it lists them. */
export function collectionsIn(
  entries: readonly IconEntry[],
): readonly string[] {
  const seen = new Set<string>();
  const order: string[] = [];
  for (const entry of entries) {
    const collection = entry?.collection;
    if (typeof collection !== "string" || seen.has(collection)) continue;
    seen.add(collection);
    order.push(collection);
  }
  return order;
}

/**
 * The markup a saved icon is written as: an inline SVG carrying the box
 * the glyph was drawn in, and no width or height, so the icon takes the
 * size it is given. `fill="currentColor"` lets an unpainted glyph follow
 * the text colour; a glyph that strokes paints its own paths.
 */
export function iconMarkup(glyph: IconGlyph): string {
  if (
    typeof glyph?.body !== "string" ||
    !Number.isFinite(glyph.width) ||
    !Number.isFinite(glyph.height)
  ) {
    return "";
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${glyph.width} ${glyph.height}" fill="currentColor">${glyph.body}</svg>`;
}

/** Where a saved icon came from, as one line; unstated parts are omitted. */
export function attributionText(attribution: IconAttribution): string {
  const parts = [
    attribution?.collection,
    attribution?.author,
    attribution?.license,
  ]
    .filter((part): part is string => typeof part === "string" && part !== "");
  return parts.length > 0 ? parts.join(" · ") : "no source recorded";
}

/** The installed collections, with who made them and under what licence. */
export const loadIconCollections = once(
  async (): Promise<readonly IconCollection[]> => {
    const client = await spinClient();
    const rows = await client.icons.collections({});
    return rows
      .filter(
        (row): row is IconCollection =>
          typeof row?.prefix === "string" && typeof row?.name === "string",
      )
      .map((row) => ({
        prefix: row.prefix,
        name: row.name,
        author: typeof row.author === "string" ? row.author : null,
        license: typeof row.license === "string" ? row.license : null,
      }));
  },
);

/** The icons the project has saved; not cached, they change while open. */
export async function loadSavedIcons(): Promise<readonly SavedIcon[]> {
  const client = await spinClient();
  const icons = await client.icons.saved.list({});
  return icons.map((icon) => ({
    name: icon.name,
    markup: icon.markup,
    attribution: icon.attribution,
  }));
}

/** A saved-icons call, reported as `{ error }` like the daemon answers. */
async function savedResult(
  call: () => Promise<{ readonly error?: string | null }>,
): Promise<{ error: string | null }> {
  const result = await call();
  return { error: result.error ?? null };
}

/** Saves one icon into the project's library, and says what it did. */
export async function saveSavedIcon(
  name: string,
  markup: string,
  attribution: IconAttribution,
): Promise<{ error: string | null }> {
  return savedResult(async () => {
    const client = await spinClient();
    return client.icons.saved.save({ name, markup, attribution });
  });
}

/** Removes one icon from the project's library, and says what it did. */
export async function removeSavedIcon(
  name: string,
): Promise<{ error: string | null }> {
  return savedResult(async () => {
    const client = await spinClient();
    return client.icons.saved.remove({ name });
  });
}
