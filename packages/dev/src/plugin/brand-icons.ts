import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { IconResolver } from "@spinjs/spinnaret/icons";
import { iconGlyph, installedIconSets } from "@spinjs/server/project/icon-catalog";
import { brandIconDeclarations, type BrandIconMap } from "@spinjs/server/project/brand-icon-map";
import { loadBrandMap } from "@spinjs/server/project/brand-icons";
import {
  brandIconRef,
  createBrandIconResolverCore,
  iconModuleJs,
  parseLibraryMapping,
  parseRef,
  parseSvgFile,
  type BrandResolverInput,
  type LibraryMapping,
  type ParsedRef,
} from "./brand-icons-core.ts";

export {
  brandIconRef,
  iconModuleJs,
  parseLibraryMapping,
  parseRef,
  parseSvgFile,
  type LibraryMapping,
  type ParsedRef,
};

export interface BrandIcons {
  readonly resolver: IconResolver;
  readonly js: string;
  readonly dts: string;
}

export function createBrandIconResolver(
  input: Omit<BrandResolverInput, "lookup">,
): IconResolver {
  const installed = new Set(installedIconSets());
  return createBrandIconResolverCore({
    ...input,
    lookup: {
      hasSet: (set) => installed.has(set),
      glyph: (set, name) => iconGlyph(set, name),
    },
  });
}

export async function resolveBrandIcons(options: {
  themesDir: string;
  brands: readonly string[];
  starter: BrandIconMap;
  mappings: Readonly<Record<string, LibraryMapping>>;
  sizes: readonly string[];
  specifierPrefixes?: readonly string[];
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
  const dts = brandIconDeclarations(
    options.specifierPrefixes ?? [],
    resolver.names,
    Object.values(options.mappings).flatMap((mapping) => mapping.styles),
  );
  return { resolver, js: iconModuleJs(resolver.defaultStyle), dts };
}
