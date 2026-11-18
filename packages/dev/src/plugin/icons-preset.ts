import type { Preset } from "@unocss/core";
import presetIcons from "@unocss/preset-icons";
import type { SpinPluginOptions } from "./project-sources.ts";

/**
 * The icon data a lazy collection loader hands `@unocss/preset-icons`.
 *
 * Structural rather than the `@iconify/types` import: that package arrives
 * transitively through the icons preset, and a direct import would add a
 * dependency for one annotation. The loader only reads the `icons` table
 * (each body an SVG fragment string), so this states what the preset
 * consumes and lets the excess of a real `icons.json` flow through.
 */
interface IconCollection {
  readonly prefix: string;
  readonly width?: number;
  readonly height?: number;
  readonly icons: Record<
    string,
    { readonly body: string; readonly width?: number; readonly height?: number }
  >;
}

/**
 * Validate a parsed `icons.json` just far enough to hand it on.
 *
 * `JSON.parse` answers `unknown`, and the collections ship as data — a
 * corrupt install should fail loudly rather than smuggle an `as` through.
 * The `icons` table and the root `width`/`height` grid dimensions (`24x24`
 * for Lucide/Tabler, `32x32` for Carbon, `256x256` for Phosphor) are kept
 * so `@unocss/preset-icons` emits the right `viewBox` instead of cropping to
 * its `16x16` fallback.
 */
function parseIconCollection(value: unknown): IconCollection {
  if (typeof value !== "object" || value === null || !("prefix" in value) || !("icons" in value)) {
    throw new Error("[spin] invalid icon collection: expected { prefix, icons }");
  }
  if (typeof value.prefix !== "string") {
    throw new Error("[spin] invalid icon collection: missing string prefix");
  }
  if (typeof value.icons !== "object" || value.icons === null) {
    throw new Error("[spin] invalid icon collection: missing icons table");
  }
  const rootWidth =
    "width" in value && typeof value.width === "number" ? value.width : undefined;
  const rootHeight =
    "height" in value && typeof value.height === "number" ? value.height : undefined;
  const table: Record<
    string,
    { readonly body: string; readonly width?: number; readonly height?: number }
  > = {};
  for (const [iconName, entry] of Object.entries(value.icons)) {
    if (typeof entry !== "object" || entry === null || !("body" in entry) || typeof entry.body !== "string") {
      throw new Error("[spin] invalid icon collection: every icon needs a string body");
    }
    const entryWidth =
      "width" in entry && typeof entry.width === "number" ? entry.width : undefined;
    const entryHeight =
      "height" in entry && typeof entry.height === "number" ? entry.height : undefined;
    table[iconName] = {
      body: entry.body,
      ...(entryWidth === undefined ? {} : { width: entryWidth }),
      ...(entryHeight === undefined ? {} : { height: entryHeight }),
    };
  }
  return {
    prefix: value.prefix,
    ...(rootWidth === undefined ? {} : { width: rootWidth }),
    ...(rootHeight === undefined ? {} : { height: rootHeight }),
    icons: table,
  };
}

/**
 * The icons preset every app gets unless it opts out.
 *
 * The five `@iconify-json/*` collections ship in `dependencies`, so the
 * loaders read their `icons.json` from the consumer's own install rather
 * than fetching over the network — an offline build still resolves the
 * glyphs its content names. Each collection loads through a `() =>
 * IconifyJSON` thunk rather than an eagerly parsed dataset, so only the
 * collections a stylesheet actually references are read. The instance is
 * built once per stage (`cachedIcons` carries it between generates)
 * because the preset closes over its loader state.
 *
 * Returns null when `icons: false` silences the default or the consumer
 * already composed `@unocss/preset-icons` in `presets` — the explicit
 * entry wins, and composing the same preset name twice would register
 * the same rules twice.
 */
export function defaultIconsPreset(
  options: SpinPluginOptions,
  cached: Preset | null | undefined,
): Preset | null {
  if (options.icons === false) return null;
  if ((options.presets ?? []).some((preset) => preset.name === "@unocss/preset-icons")) return null;
  if (cached !== undefined) return cached;
  // Statically named dynamic ESM imports so the manifest check sees all five
  // collections and non-Node / URL-based ESM runtimes load them lazily without `createRequire`.
  const collections: Record<string, () => Promise<{ readonly icons: unknown }>> = {
    carbon: () => import("@iconify-json/carbon"),
    lucide: () => import("@iconify-json/lucide"),
    "material-symbols": () => import("@iconify-json/material-symbols"),
    ph: () => import("@iconify-json/ph"),
    tabler: () => import("@iconify-json/tabler"),
  };
  const lazy = (name: string): (() => Promise<IconCollection>) => {
    let parsed: IconCollection | null = null;
    return async (): Promise<IconCollection> => {
      if (parsed !== null) return parsed;
      const loaded = await collections[name]!();
      parsed = parseIconCollection(loaded.icons);
      return parsed;
    };
  };
  return presetIcons({
    extraProperties: {
      display: "inline-block",
      "vertical-align": "middle",
    },
    collections: {
      carbon: lazy("carbon"),
      lucide: lazy("lucide"),
      "material-symbols": lazy("material-symbols"),
      ph: lazy("ph"),
      tabler: lazy("tabler"),
    },
  });
}
