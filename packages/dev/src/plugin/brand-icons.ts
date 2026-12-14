/**
 * Brand icon resolution: brand maps + library mappings + installed iconify
 * data joined into the resolver and `spin/icons` modules. Brand SVG files
 * are preloaded so resolution stays synchronous.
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
  const record: Record<string, unknown> =
    typeof doc === "object" && doc !== null ? (doc as Record<string, unknown>) : {};
  const styles = Array.isArray(record["styles"])
    ? record["styles"].filter((s): s is string => typeof s === "string")
    : [];
  const raw = record["suffixes"];
  const suffixes: Record<string, string> = {};
  if (raw !== undefined && typeof raw === "object" && raw !== null) {
    for (const [style, suffix] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof suffix === "string") suffixes[style] = suffix;
    }
  }
  return { set: typeof record["set"] === "string" ? (record["set"] as string) : "", styles, suffixes };
}

export type ParsedRef = { set: string; glyph: string } | { file: string };

export const parseRef = (ref: string): ParsedRef => {
  if (ref.startsWith("./") || ref.startsWith("../")) return { file: ref };
  const cut = ref.indexOf(":");
  return cut < 0 ? { set: "", glyph: ref } : { set: ref.slice(0, cut), glyph: ref.slice(cut + 1) };
};

/** The brand ref naming `name`, or the starter's. Brand "" marks the starter map. */
export function brandIconRef(
  starter: BrandIconMap,
  maps: ReadonlyMap<string, BrandIconMap>,
  name: string,
): { brand: string; map: BrandIconMap; ref: string } | undefined {
  for (const [brand, map] of maps) {
    const ref = map.icons[name] ?? starter.icons[name];
    if (ref !== undefined) return { brand, map, ref };
  }
  const ref = starter.icons[name];
  return ref === undefined ? undefined : { brand: "", map: starter, ref };
}

/** SVG markup to glyph body + viewBox; a missing viewBox reads 24×24. */
export function parseSvgFile(markup: string): { svg: string; viewBox: string } {
  return {
    svg: markup.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, ""),
    viewBox: /viewBox="([^"]+)"/.exec(markup)?.[1] ?? "0 0 24 24",
  };
}

/** The `spin/icons` runtime module text for a brand default style. */
export function iconModuleJs(defaultStyle: string): string {
  return [
    `import { icon as baseIcon } from "@spinjs/runtime";`,
    ``,
    `/** Brand icons by semantic name. */`,
    `export function icon(name, opts = {}) {`,
    `  return baseIcon(name, { style: ${JSON.stringify(defaultStyle)}, ...opts });`,
    `}`,
    ``,
  ].join("\n");
}

export interface BrandResolverInput {
  readonly starter: BrandIconMap;
  readonly maps: ReadonlyMap<string, BrandIconMap>;
  readonly mappings: Readonly<Record<string, LibraryMapping>>;
  readonly sizes: readonly string[];
  /** File-backed glyphs, preloaded by the caller (sync resolution). */
  readonly fileGlyphs: ReadonlyMap<string, { svg: string; viewBox: string }>;
}

/** The icon resolver both the node stage and the vent build over their brand maps. */
export function createBrandIconResolver(input: BrandResolverInput): IconResolver {
  const { starter, maps, mappings, sizes, fileGlyphs } = input;
  const names = new Set<string>(Object.keys(starter.icons));
  for (const map of maps.values()) {
    for (const name of Object.keys(map.icons)) names.add(name);
  }
  const defaultStyle = [...maps.values()][0]?.style ?? starter.style;
  const installed = new Set(installedIconSets());
  const refOf = (name: string) => brandIconRef(starter, maps, name);

  const glyphFor = (name: string, style: string): { svg: string; viewBox: string } | { error: string } => {
    const found = refOf(name);
    if (found === undefined) return { error: `unknown icon "${name}".` };
    const parsed = parseRef(found.ref);
    if ("file" in parsed) {
      const preloaded = fileGlyphs.get(name);
      if (preloaded === undefined) {
        return { error: `"${name}" points at "${found.ref}", which is not there.` };
      }
      return preloaded;
    }
    const set = parsed.set === "" ? found.map.library : parsed.set;
    const mapping = mappings[set];
    const glyph = parsed.set === "" ? `${parsed.glyph}${mapping?.suffixes[style] ?? ""}` : parsed.glyph;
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

  return {
    names,
    defaultStyle,
    closestName: (name) => closest([...names], name),
    stylesFor: (name) => {
      const found = refOf(name);
      if (found === undefined) return null;
      const parsed = parseRef(found.ref);
      if ("file" in parsed) return [defaultStyle];
      if (parsed.set !== "") {
        const mapping = mappings[parsed.set];
        if (mapping === undefined) return [defaultStyle];
        return mapping.styles.filter((style) =>
          iconGlyph(parsed.set, `${parsed.glyph}${mapping.suffixes[style] ?? ""}`) !== undefined,
        );
      }
      const mapping = mappings[found.map.library];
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
    sizeExists: (size) => sizes.includes(size),
    sizes,
  };
}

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
  const files = new Map<string, { svg: string; viewBox: string }>();
  for (const name of names) {
    const found = brandIconRef(options.starter, maps, name);
    if (found === undefined) continue;
    const parsed = parseRef(found.ref);
    if (!("file" in parsed) || found.brand === "") continue;
    try {
      files.set(name, parseSvgFile(await readFile(join(options.themesDir, found.brand, parsed.file), "utf8")));
    } catch {
      // Missing files report at compile time, with the resolved path.
    }
  }
  const resolver = createBrandIconResolver({
    starter: options.starter,
    maps,
    mappings: options.mappings,
    sizes: options.sizes,
    fileGlyphs: files,
  });
  const union = [...resolver.names].sort().map((name) => `"${name}"`).join(" | ");
  const styleUnion = [...new Set(Object.values(options.mappings).flatMap((m) => m.styles))]
    .sort()
    .map((style) => `"${style}"`)
    .join(" | ");
  const js = iconModuleJs(resolver.defaultStyle);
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
  const dts = modules.flatMap((id) => [`declare module "${id}" {`, ...moduleBody, `}`, ``]).join("\n");
  return { resolver, js, dts };
}
