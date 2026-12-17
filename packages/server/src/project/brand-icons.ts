/**
 * Brand icon maps: semantic names to glyph refs, merged over `$extends`.
 * Merging is per-key, later winning. An unknown `$extends` target, a
 * cycle, or a malformed map in the chain fails aloud.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isRecord } from "./brand.ts";

/** A brand icon map as authored: library, default style, and name refs. */
export interface BrandIconMap {
  readonly library: string;
  readonly style: string;
  readonly icons: Readonly<Record<string, string>>;
}

const MINIMAL = "minimal";
const ICONS_FILE = "icons.json";

/** Read and merge a brand's icon map over its `$extends` chain. `themesDir` holds `<brand>/icons.json` files. */
export async function loadBrandMap(
  themesDir: string,
  brand: string,
  starter: BrandIconMap,
): Promise<BrandIconMap> {
  const layers: Record<string, unknown>[] = [];
  let current: string | undefined = brand;
  const seen = new Set<string>();
  let top = true;
  while (current !== undefined && (top || current !== MINIMAL)) {
    if (seen.has(current)) {
      throw new Error(`[spin] icons.json $extends cycle at "${current}".`);
    }
    seen.add(current);
    let doc: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(await readFile(join(themesDir, current, ICONS_FILE), "utf8"));
      if (!isRecord(parsed)) {
        throw new Error(`[spin] brand "${current}" icons.json is invalid: expected a JSON object.`);
      }
      doc = parsed;
    } catch (err) {
      if (!top && err instanceof Error && err.message.startsWith("[spin]")) throw err;
      // A brand without a map is the starter; a chain pointing at a
      // missing map is a typo and fails aloud.
      if (top) return { ...starter, icons: { ...starter.icons } };
      throw new Error(
        `[spin] brand "${current}" has no icons.json at ${join(themesDir, current, ICONS_FILE)}.`,
      );
    }
    top = false;
    layers.push(doc);
    const parent = doc["$extends"];
    current = typeof parent === "string" ? parent : undefined;
  }
  return mergeBrandIconMaps(layers.reverse(), starter);
}

/** Merge brand-map layers (root first) over the starter map, per key. Non-object layers/entries are skipped. */
export function mergeBrandIconMaps(
  layers: readonly Record<string, unknown>[],
  starter: BrandIconMap,
): BrandIconMap {
  let library = starter.library;
  let style = starter.style;
  const icons: Record<string, string> = { ...starter.icons };
  for (const layer of layers) {
    if (!isRecord(layer)) continue;
    if (typeof layer["library"] === "string") library = layer["library"] as string;
    if (typeof layer["style"] === "string") style = layer["style"] as string;
    const entries = layer["icons"];
    if (isRecord(entries)) {
      for (const [name, ref] of Object.entries(entries)) {
        if (typeof ref === "string") icons[name] = ref;
      }
    }
  }
  return { library, style, icons };
}
