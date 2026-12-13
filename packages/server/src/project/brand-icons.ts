/**
 * Brand icon maps: semantic names to glyph refs, merged over `$extends`.
 *
 * A brand declares its icons in `spin/<brand>/icons.json`; the chain ends
 * at the toolchain's starter map. Merging is per-key, later winning, so a
 * brand overrides one glyph without restating the set. Unknown `$extends`
 * targets fail aloud — a map that points nowhere would silently render
 * nothing.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** A brand icon map as authored: library, default style, and name refs. */
export interface BrandIconMap {
  readonly library: string;
  readonly style: string;
  readonly icons: Readonly<Record<string, string>>;
}

/** Read and merge a brand's icon map over its `$extends` chain. `themesDir` is the directory holding `<brand>/icons.json` files. */
export async function loadBrandMap(
  themesDir: string,
  brand: string,
  starter: BrandIconMap,
): Promise<BrandIconMap> {
  const layers: Record<string, unknown>[] = [];
  let current: string | undefined = brand;
  const seen = new Set<string>();
  let top = true;
  while (current !== undefined && current !== "minimal") {
    if (seen.has(current)) {
      throw new Error(`[spin] icons.json $extends cycle at "${current}".`);
    }
    seen.add(current);
    let doc: Record<string, unknown>;
    try {
      doc = JSON.parse(await readFile(join(themesDir, current, "icons.json"), "utf8")) as Record<
        string,
        unknown
      >;
    } catch {
      // A brand without a map is the starter; a chain that points at a
      // missing map is a typo and fails aloud.
      if (top) return { ...starter, icons: { ...starter.icons } };
      throw new Error(
        `[spin] brand "${current}" has no icons.json at ${join(themesDir, current, "icons.json")}.`,
      );
    }
    top = false;
    layers.push(doc);
    const parent = doc["$extends"];
    current = typeof parent === "string" ? parent : undefined;
  }
  return mergeBrandIconMaps(layers.reverse(), starter);
}

/** Merge brand-map layers (root first) over the starter map, per key. */
export function mergeBrandIconMaps(
  layers: readonly Record<string, unknown>[],
  starter: BrandIconMap,
): BrandIconMap {
  let library = starter.library;
  let style = starter.style;
  const icons: Record<string, string> = { ...starter.icons };
  for (const layer of layers) {
    if (typeof layer["library"] === "string") library = layer["library"] as string;
    if (typeof layer["style"] === "string") style = layer["style"] as string;
    const entries = layer["icons"];
    if (entries !== undefined && typeof entries === "object" && entries !== null) {
      for (const [name, ref] of Object.entries(entries as Record<string, unknown>)) {
        if (typeof ref === "string") icons[name] = ref;
      }
    }
  }
  return { library, style, icons };
}
