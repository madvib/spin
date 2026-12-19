import type { IconResolver } from "@spinjs/spinnaret/icons";
import type { BrandIconMap } from "@spinjs/server/project/brand-icon-map";
import { closest } from "@spinjs/spinnaret";

export interface IconBody {
  readonly body: string;
  readonly width: number;
  readonly height: number;
}

export interface IconifyGlyphData {
  readonly body?: string;
  readonly width?: number;
  readonly height?: number;
  readonly hidden?: boolean;
  readonly parent?: string;
}

export interface IconifySetData {
  readonly prefix?: string;
  readonly width?: number;
  readonly height?: number;
  readonly icons?: Readonly<Record<string, IconifyGlyphData>>;
  readonly aliases?: Readonly<Record<string, IconifyGlyphData>>;
}

export interface IconGlyphLookup {
  readonly hasSet: (set: string) => boolean;
  readonly glyph: (set: string, name: string) => IconBody | undefined;
}

export interface LibraryMapping {
  readonly set: string;
  readonly styles: readonly string[];
  readonly suffixes: Readonly<Record<string, string>>;
}

export type ParsedRef = { set: string; glyph: string } | { file: string };

const DEFAULT_GLYPH_SIZE = 16;

function dimensionOf(glyph: IconifyGlyphData, set: IconifySetData): IconBody | undefined {
  if (glyph.body === undefined) return undefined;
  return {
    body: glyph.body,
    width: glyph.width ?? set.width ?? DEFAULT_GLYPH_SIZE,
    height: glyph.height ?? set.height ?? DEFAULT_GLYPH_SIZE,
  };
}

export function indexIconifySet(set: IconifySetData, target: Map<string, IconBody> = new Map()): Map<string, IconBody> {
  const icons = set.icons ?? {};
  for (const [name, glyph] of Object.entries(icons)) {
    if (glyph.hidden === true) continue;
    const body = dimensionOf(glyph, set);
    if (body !== undefined) target.set(name, body);
  }
  for (const [name, alias] of Object.entries(set.aliases ?? {})) {
    if (alias.hidden === true) continue;
    const parent = alias.parent !== undefined ? icons[alias.parent] : undefined;
    if (parent === undefined || parent.hidden === true) continue;
    const body = dimensionOf(
      {
        body: alias.body ?? parent.body,
        width: alias.width ?? parent.width,
        height: alias.height ?? parent.height,
      },
      set,
    );
    if (body !== undefined) target.set(name, body);
  }
  return target;
}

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

export const parseRef = (ref: string): ParsedRef => {
  if (ref.startsWith("./") || ref.startsWith("../")) return { file: ref };
  const cut = ref.indexOf(":");
  return cut < 0 ? { set: "", glyph: ref } : { set: ref.slice(0, cut), glyph: ref.slice(cut + 1) };
};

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

export function parseSvgFile(markup: string): { svg: string; viewBox: string } {
  return {
    svg: markup.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, ""),
    viewBox: /viewBox="([^"]+)"/.exec(markup)?.[1] ?? "0 0 24 24",
  };
}

export function iconModuleJs(defaultStyle: string): string {
  return [
    `import { icon as baseIcon } from "@spinjs/spin";`,
    ``,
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
  readonly fileGlyphs: ReadonlyMap<string, { svg: string; viewBox: string }>;
  readonly lookup: IconGlyphLookup;
}

export function createBrandIconResolverCore(input: BrandResolverInput): IconResolver {
  const { starter, maps, mappings, sizes, fileGlyphs, lookup } = input;
  const names = new Set<string>(Object.keys(starter.icons));
  for (const map of maps.values()) {
    for (const name of Object.keys(map.icons)) names.add(name);
  }
  const defaultStyle = [...maps.values()][0]?.style ?? starter.style;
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
    if (!lookup.hasSet(set)) {
      return { error: `"${set}" is not installed — add "@iconify-json/${set}".` };
    }
    const body = lookup.glyph(set, glyph);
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
          lookup.glyph(parsed.set, `${parsed.glyph}${mapping.suffixes[style] ?? ""}`) !== undefined,
        );
      }
      const mapping = mappings[found.map.library];
      if (mapping === undefined) return [];
      return mapping.styles.filter(
        (style) =>
          mapping.suffixes[style] !== undefined &&
          lookup.glyph(found.map.library, `${parsed.glyph}${mapping.suffixes[style]}`) !== undefined,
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
