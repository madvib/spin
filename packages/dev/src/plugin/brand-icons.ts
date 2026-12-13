/**
 * Brand icon resolution for the bundler: names to glyphs, types to editors.
 *
 * The brand map names semantics; library mappings name glyphs per style;
 * installed iconify data draws them. This module joins the three into the
 * resolver the compiler reads and the `spin/icons` module + types authors
 * import. Brand SVG files are read up front, so resolution stays
 * synchronous; everything else resolves through installed sets, and every
 * miss names what exists.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { IconResolver } from "@spinjs/spinnaret/icons";
import { iconGlyph, installedIconSets } from "@spinjs/server/procedures";
import { loadBrandMap, PROJECT_DIR, type BrandIconMap } from "@spinjs/server/project";
import { closest } from "@spinjs/spinnaret";

/** A shipped library mapping: style suffixes per set. */
export interface LibraryMapping {
  readonly set: string;
  readonly styles: readonly string[];
  readonly suffixes: Readonly<Record<string, string>>;
}

/** What the plugin passes the icon compiler: resolution plus module text. */
export interface BrandIcons {
  readonly resolver: IconResolver;
  /** The `spin/icons` runtime module. */
  readonly js: string;
  /** The `spin/icons` editor module. */
  readonly dts: string;
}

/** A mapping document in shape. Documents arrive imported. */
export function parseLibraryMapping(doc: unknown): LibraryMapping {
  const record = doc as Record<string, unknown>;
  const styles = Array.isArray(record["styles"]) ? (record["styles"] as string[]) : [];
  const raw = record["suffixes"];
  const suffixes: Record<string, string> = {};
  if (raw !== undefined && typeof raw === "object" && raw !== null) {
    for (const [style, suffix] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof suffix === "string") suffixes[style] = suffix;
    }
  }
  return { set: typeof record["set"] === "string" ? (record["set"] as string) : "", styles, suffixes };
}

type ParsedRef = { set: string; glyph: string } | { file: string };

const parseRef = (ref: string): ParsedRef => {
  if (ref.startsWith("./") || ref.startsWith("../")) return { file: ref };
  const cut = ref.indexOf(":");
  return cut < 0 ? { set: "", glyph: ref } : { set: ref.slice(0, cut), glyph: ref.slice(cut + 1) };
};

/** Resolve brand icon names for one project: maps, mappings, and data joined. `themesDir` holds `<brand>/icons.json`. */
export async function resolveBrandIcons(options: {
  themesDir: string;
  brands: readonly string[];
  starter: BrandIconMap;
  mappings: Readonly<Record<string, LibraryMapping>>;
  sizes: readonly string[];
  specifierPrefix?: string;
}): Promise<BrandIcons> {
  const maps = new Map<string, BrandIconMap>();
  for (const brand of options.brands) {
    maps.set(brand, await loadBrandMap(options.themesDir, brand, options.starter));
  }
  const names = new Set<string>(Object.keys(options.starter.icons));
  for (const map of maps.values()) {
    for (const name of Object.keys(map.icons)) names.add(name);
  }
  const defaultStyle = [...maps.values()][0]?.style ?? options.starter.style;
  const installed = new Set(installedIconSets());
  const files = new Map<string, { svg: string; viewBox: string }>();

  const refOf = (name: string): { brand: string; map: BrandIconMap; ref: string } | undefined => {
    for (const [brand, map] of maps) {
      const ref = map.icons[name] ?? options.starter.icons[name];
      if (ref !== undefined) return { brand, map, ref };
    }
    const starter = options.starter.icons[name];
    if (starter !== undefined) {
      return {
        brand: "",
        map: options.starter,
        ref: starter,
      };
    }
    return undefined;
  };

  for (const name of names) {
    const found = refOf(name);
    if (found === undefined) continue;
    const parsed = parseRef(found.ref);
    if (!("file" in parsed) || found.brand === "") continue;
    try {
      const markup = await readFile(join(options.themesDir, found.brand, parsed.file), "utf8");
      const body = markup.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
      const box = /viewBox="([^"]+)"/.exec(markup)?.[1] ?? "0 0 24 24";
      files.set(name, { svg: body, viewBox: box });
    } catch {
      // Missing files report at compile time, with the resolved path.
    }
  }

  const glyphFor = (name: string, style: string): { svg: string; viewBox: string } | { error: string } => {
    const found = refOf(name);
    if (found === undefined) return { error: `unknown icon "${name}".` };
    const parsed = parseRef(found.ref);
    if ("file" in parsed) {
      const preloaded = files.get(name);
      if (preloaded === undefined) {
        return { error: `"${name}" points at "${found.ref}", which is not there.` };
      }
      return preloaded;
    }
    const set = parsed.set === "" ? found.map.library : parsed.set;
    const mapping = options.mappings[set];
    const stem = parsed.set === "" ? parsed.glyph : parsed.glyph;
    const suffix = parsed.set === "" ? (mapping?.suffixes[style] ?? "") : "";
    const glyph = `${stem}${suffix}`;
    if (parsed.set === "" && mapping !== undefined && mapping.suffixes[style] === undefined) {
      return { error: `"${name}" has no "${style}" style in "${set}".` };
    }
    if (!installed.has(set)) {
      return { error: `"${set}" is not installed — add "@iconify-json/${set}".` };
    }
    const body = iconGlyph(set, glyph);
    if (body === undefined) {
      return { error: `"${set}:${glyph}" names no glyph in the installed data.` };
    }
    return { svg: body.body, viewBox: `0 0 ${body.width} ${body.height}` };
  };

  const resolver: IconResolver = {
    names,
    defaultStyle,
    closestName: (name) => closest([...names], name),
    stylesFor: (name) => {
      const found = refOf(name);
      if (found === undefined) return null;
      const parsed = parseRef(found.ref);
      if ("file" in parsed) return [defaultStyle];
      if (parsed.set !== "") {
        const mapping = options.mappings[parsed.set];
        if (mapping === undefined) return [defaultStyle];
        return mapping.styles.filter((style) =>
          iconGlyph(parsed.set, `${parsed.glyph}${mapping.suffixes[style] ?? ""}`) !== undefined,
        );
      }
      const mapping = options.mappings[found.map.library];
      if (mapping === undefined) return [];
      return mapping.styles.filter(
        (style) =>
          mapping.suffixes[style] !== undefined &&
          iconGlyph(found.map.library, `${parsed.glyph}${mapping.suffixes[style]}`) !== undefined,
      );
    },
    glyphFor: (name, style) => {
      const out = glyphFor(name, style);
      return "svg" in out ? out : { error: out.error };
    },
    sizeExists: (size) => options.sizes.includes(size),
    sizes: options.sizes,
  };

  const union = [...names].sort().map((name) => `"${name}"`).join(" | ");
  const styleUnion = [...new Set(Object.values(options.mappings).flatMap((m) => m.styles))]
    .sort()
    .map((style) => `"${style}"`)
    .join(" | ");
  const js = [
    `import { icon as baseIcon } from "@spinjs/runtime";`,
    ``,
    `/** Brand icons by semantic name. */`,
    `export function icon(name, opts = {}) {`,
    `  return baseIcon(name, { style: ${JSON.stringify(defaultStyle)}, ...opts });`,
    `}`,
    ``,
  ].join("\n");
  const prefix = options.specifierPrefix ?? PROJECT_DIR;
  const moduleBody = [
    `  /** Semantic icon names the brand serves. */`,
    `  export type IconName = ${union || "never"};`,
    `  /** Glyph styles the mappings ship. */`,
    `  export type IconStyle = ${styleUnion || "never"};`,
    `  /** One icon, one atomic class. */`,
    `  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;`,
  ];
  const modules =
    prefix === PROJECT_DIR
      ? [`${PROJECT_DIR}/icons`]
      : [`${prefix}/icons`, `${PROJECT_DIR}/icons`];
  const dts = [
    ...modules.flatMap((id) => [`declare module "${id}" {`, ...moduleBody, `}`, ``]),
  ].join("\n");
  return { resolver, js, dts };
}
