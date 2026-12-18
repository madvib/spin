/**
 * Brand icon maps: semantic names to glyph refs, merged over `$extends`.
 * Merging is per-key, later winning. An unknown `$extends` target, a
 * cycle, or a malformed map in the chain fails aloud.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isRecord, mergeBrandIconMaps, type BrandIconMap } from "./brand.ts";

export { mergeBrandIconMaps, type BrandIconMap } from "./brand.ts";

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


