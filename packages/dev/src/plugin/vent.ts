/** Filesystem-free stylesheet plugin for sandboxed bundlers. */

import { dirname, resolve } from "node:path";
import {
  scanFileMap,
  type ContentMap,
  type ContentOptions,
} from "@spinjs/build/content-map";
import { checkStrictClasses } from "@spinjs/build/strict-classes";
import {
  PROJECT_DIR,
  STYLES_FILENAME,
} from "@spinjs/server/project/facts";
import {
  generateTokens,
  mergeThemeDocuments,
  parseTokens,
  stripTokenTypes,
  type ThemeDocument,
} from "@spinjs/theme";
import { PRIMITIVES } from "@spinjs/primitives/definitions";
import { iconGlyph, installedIconSets } from "@spinjs/server/procedures";
import { mergeBrandIconMaps, type BrandIconMap } from "@spinjs/server/project";
import { closest } from "@spinjs/spinnaret";
import type { IconResolver } from "@spinjs/spinnaret/icons";
import {
  renderComponentsModule,
  resolveIncludesSync,
  tagForComponentSource,
  transformMarkup,
} from "@spinjs/runtime/compiler";
import { compileRecipesSheet, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache, setParseSync, type ParseSyncImpl } from "@spinjs/spinnaret";
import { parseLibraryMapping, type LibraryMapping } from "./brand-icons.ts";
import { MINIMAL_ICONS, PH_ICONS, TABLER_ICONS } from "./icon-maps.ts";

/** The virtual stylesheet id, shared with the node stage. */
const VIRTUAL_ID = "/__spin.css";
const VIRTUAL_TOKENS = "/__spin_tokens.ts";
const VIRTUAL_PRIMITIVES = "/__spin_primitives.ts";
const VIRTUAL_ICONS = "/__spin_icons.ts";
const VIRTUAL_COMPONENTS = "/__spin_components.ts";

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * What `spinVent()` needs: the workspace as data.
 *
 * A sandboxed bundler (Jibe's Vent) externalizes `@spinjs/dev` to an ESM
 * CDN, where `node:fs` loads throwing stubs instead of the workspace —
 * so this entry reads nothing. The host (usually `vent.config.ts`,
 * whose harness virtualizes `node:fs` for config evaluation) snapshots
 * the workspace and passes it in.
 *
 * No integration, no overlay, no dev server: `themes` arrives merged,
 * every generate is a one-shot build, and strict violations throw.
 */
export interface SpinVentOptions {
  /** Workspace snapshot: relative posix path → text. The only source read. */
  readonly files: Readonly<Record<string, string>>;
  /** Merged theme documents: composed before the call, served verbatim. */
  readonly themes: Record<string, ThemeDocument>;
  /** What to scan. Defaults to every snapshotted file. */
  readonly content?: ContentOptions;
  /** Fail the build on classes the theme cannot produce. */
  readonly strictClasses?: boolean;
  /**
   * Import prefix of the generated design-system modules. Absent, the
   * co-located `spin/*` spellings; the `spin/*` spellings stay aliases
   * when a package prefix is declared.
   */
  readonly specifierPrefix?: string;
  /**
   * Snapshot-relative themes dir segment (`spin` by default): brand icon
   * maps and DS primitive files are discovered under it.
   */
  readonly themesDir?: string;
  /**
   * The oxc parser for usage proofing: pass the wasm build's `parseSync`
   * in browser realms. Absent: whatever parser the host already installed
   * (Node entries install the native build).
   */
  readonly parseSync?: ParseSyncImpl;
  /**
   * Custom-element prefix for snapshot `.spin` files under the components
   * dir. Absent, `spin` (tags read `spin-<name>`).
   */
  readonly elementPrefix?: string;
  /** Snapshot dir `.spin` components live in. Defaults to `spin/components`. */
  readonly componentsDir?: string;
}

/**
 * What a Rolldown host consumes: a name and the two hooks the sheet needs.
 *
 * Structural on purpose — the sandbox resolves this package through an ESM
 * CDN, so the contract is the object shape, not an adapter class.
 */
export interface SpinVentPlugin {
  readonly name: string;
  resolveId(id: string, importer?: string): string | null | Promise<string | null>;
  load(id: string): string | null | Promise<string | null>;
}

/**
 * The stylesheet plugin for hosts without a filesystem.
 *
 * A plain `{ name, resolveId, load }` object, which is all a Rolldown host
 * consumes: `spin/styles.css` (and its `spin.css` alias)
 * resolves to the virtual sheet, whose bytes are generated from `files`.
 * Everything on this path is pure string work — `node:path` for math,
 * never `node:fs` — so CDN stubbing cannot break it.
 *
 * Sandbox scope, by construction: no `spin.ts` integration, no project
 * dts, no raw-CSS import refusal. `.spin` files in the snapshot compile
 * through the same transform the bundler stage runs (includes resolved
 * against the snapshot, actions found beside the markup). The strict
 * gate still judges every worn class.
 */
export function spinVent(options: SpinVentOptions): SpinVentPlugin {
  if (options.parseSync !== undefined) setParseSync(options.parseSync);
  const recipesCache = createProjectCache();
  /** The sheet for this snapshot: the node stage's generate, map-backed. */
  async function generate(): Promise<string> {
    if (options.parseSync !== undefined) setParseSync(options.parseSync);
    const themes = options.themes;
    const content = options.content ?? {};
    const contentFiles = scanFileMap(options.files, {
      filesystem: content.filesystem ?? ["**/*"],
      ...(content.pipeline === undefined ? {} : { pipeline: content.pipeline }),
    });
    // Absolute keys under a root of `/`: the gate stays pure string math,
    // never resolving a relative path against a working directory.
    const strictFiles: ContentMap = new Map();
    for (const [key, text] of contentFiles) {
      strictFiles.set(`/${key.replace(/^\.\//, "").replace(/^\/+/, "")}`, text);
    }
    await checkStrictClasses({
      files: strictFiles,
      themes,
      strict: options.strictClasses,
      envMode: "build",
      root: "/",
      report: (message) => console.warn(message),
    });
    const recipes = compileRecipesSheet({
      files: { ...options.files },
      themes,
      emitReset: true,
      specifierPrefix: options.specifierPrefix,
      cache: recipesCache,
      icons: iconResolver(),
    });
    throwOrReportRecipes(recipes.diagnostics, {
      strict: options.strictClasses,
      envMode: "build",
      report: (message) => console.warn(message),
    });
    return recipes.css;
  }

  function tokensModule(): string {
    const docs = Object.values(options.themes);
    if (docs.length === 0) {
      throw new Error(
        `spinVent: themes is empty — ${options.specifierPrefix ?? PROJECT_DIR}/tokens needs at least one theme document`,
      );
    }
    const merged = docs.reduce<ThemeDocument>(
      (acc, doc) => mergeThemeDocuments(acc, doc),
      docs[0]!,
    );
    const parsed = parseTokens(merged);
    if (!parsed.ok) throw new Error(`spinVent: theme does not parse: ${parsed.error}`);
    return stripTokenTypes(generateTokens(parsed.tree));
  }

  function primitivesModule(): string {
    const shipped = PRIMITIVES.map((entry) => entry.exportName);
    const extraLines: string[] = [];
    const overridden = new Set<string>();
    for (const [key, text] of Object.entries(options.files)) {
      if (
        !new RegExp(
          `(^|/)${escapeRegExp(options.themesDir ?? PROJECT_DIR)}/primitives/[\\w-]+\\.primitive\\.ts$`,
        ).test(key)
      ) continue;
      const clean = key.replace(/^\.\//, "").replace(/^\/+/, "");
      const exported = new Set<string>();
      for (const match of text.matchAll(/export\s+const\s+(\w+)/g)) exported.add(match[1]!);
      for (const match of text.matchAll(/export\s*\{([^}]+)\}/g)) {
        for (const part of (match[1] ?? "").split(",")) {
          const name = part.trim().split(/\s+as\s+/).pop()?.trim();
          if (name) exported.add(name);
        }
      }
      for (const name of exported) {
        overridden.add(name);
        extraLines.push(`export { ${name} } from "/${clean}";`);
      }
    }
    const kept = shipped.filter((name) => !overridden.has(name));
    return [`export { ${kept.join(", ")} } from "@spinjs/runtime/primitives";`, ...extraLines].join("\n") + "\n";
  }

  /** Brand map for one theme name, composed from snapshot `icons.json` layers. */
  function brandMapFor(brand: string): BrandIconMap {
    const starter = MINIMAL_ICONS as BrandIconMap;
    const layers: Record<string, unknown>[] = [];
    const seen = new Set<string>();
    let current: string | undefined = brand;
    while (current !== undefined && current !== "minimal" && !seen.has(current)) {
      seen.add(current);
      const pattern = new RegExp(
        `(^|/)${escapeRegExp(options.themesDir ?? PROJECT_DIR)}/${escapeRegExp(current)}/icons\\.json$`,
      );
      const key = Object.keys(options.files).find((candidate) => pattern.test(candidate));
      if (key === undefined) break;
      let doc: Record<string, unknown>;
      try {
        doc = JSON.parse(options.files[key]!) as Record<string, unknown>;
      } catch {
        break;
      }
      layers.push(doc);
      const parent = doc["$extends"];
      current = typeof parent === "string" ? parent : undefined;
    }
    return mergeBrandIconMaps(layers.reverse(), starter);
  }

  /** The snapshot icon resolver: brand maps over installed iconify sets. */
  function iconResolver(): IconResolver {
    const starter = MINIMAL_ICONS as BrandIconMap;
    const mappings: Record<string, LibraryMapping> = {};
    for (const doc of [TABLER_ICONS, PH_ICONS]) {
      const mapping = parseLibraryMapping(doc);
      mappings[mapping.set] = mapping;
    }
    const maps = new Map<string, BrandIconMap>();
    for (const brand of Object.keys(options.themes)) maps.set(brand, brandMapFor(brand));
    const names = new Set<string>([
      ...Object.keys(starter.icons),
      ...[...maps.values()].flatMap((map) => Object.keys(map.icons)),
    ]);
    const defaultStyle = [...maps.values()][0]?.style ?? starter.style;
    const installed = new Set(installedIconSets());
    const files = new Map<string, { svg: string; viewBox: string }>();
    type ParsedRef = { set: string; glyph: string } | { file: string };
    const parseRef = (ref: string): ParsedRef => {
      if (ref.startsWith("./") || ref.startsWith("../")) return { file: ref };
      const cut = ref.indexOf(":");
      return cut < 0 ? { set: "", glyph: ref } : { set: ref.slice(0, cut), glyph: ref.slice(cut + 1) };
    };
    const refOf = (name: string): { brand: string; map: BrandIconMap; ref: string } | undefined => {
      for (const [brand, map] of maps) {
        const ref = map.icons[name] ?? starter.icons[name];
        if (ref !== undefined) return { brand, map, ref };
      }
      const ref = starter.icons[name];
      return ref === undefined ? undefined : { brand: "", map: starter, ref };
    };
    for (const name of names) {
      const found = refOf(name);
      if (found === undefined || found.brand === "") continue;
      const parsed = parseRef(found.ref);
      if (!("file" in parsed)) continue;
      const key = Object.keys(options.files).find(
        (candidate) =>
          candidate.endsWith(
            `${options.themesDir ?? PROJECT_DIR}/${found.brand}/${parsed.file.replace(/^\.\//, "")}`,
          ),
      );
      if (key === undefined) continue;
      const markup = options.files[key]!;
      const body = markup.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
      const box = /viewBox="([^"]+)"/.exec(markup)?.[1] ?? "0 0 24 24";
      files.set(name, { svg: body, viewBox: box });
    }
    const glyphFor = (
      name: string,
      style: string,
    ): { svg: string; viewBox: string } | { error: string } => {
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
      const mapping = mappings[set];
      const suffix = parsed.set === "" ? (mapping?.suffixes[style] ?? "") : "";
      const glyph = `${parsed.glyph}${suffix}`;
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
    const sizes = ((): readonly string[] => {
      const docs = Object.values(options.themes);
      if (docs.length === 0) return [];
      const merged = docs.reduce<ThemeDocument>(
        (acc, doc) => mergeThemeDocuments(acc, doc),
        docs[0]!,
      );
      const parsed = parseTokens(merged);
      if (!parsed.ok) return [];
      const group = (parsed.tree as readonly unknown[]).find(
        (node): node is { name: string; children?: readonly unknown[] } =>
          typeof node === "object" &&
          node !== null &&
          (node as { name?: unknown }).name === "icon",
      );
      return ((group?.children ?? []) as readonly { name?: unknown }[])
        .map((child) => child.name)
        .filter((name): name is string => typeof name === "string");
    })();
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
          return mapping.styles.filter(
            (style) =>
              iconGlyph(parsed.set, `${parsed.glyph}${mapping.suffixes[style] ?? ""}`) !== undefined,
          );
        }
        const mapping = mappings[found.map.library];
        if (mapping === undefined) return [];
        return mapping.styles.filter(
          (style) =>
            mapping.suffixes[style] !== undefined &&
            iconGlyph(found.map.library, `${parsed.glyph}${mapping.suffixes[style]}`) !==
              undefined,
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

  function iconsModule(): string {
    const firstBrand = Object.keys(options.themes)[0];
    const defaultStyle =
      firstBrand === undefined
        ? (MINIMAL_ICONS as BrandIconMap).style
        : brandMapFor(firstBrand).style;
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

  /** The snapshot key a `.spin` import names, importer-relative or exact. */
  function spinKeyFor(id: string, importer?: string): string | null {
    const clean = id.split("?")[0]!.replace(/^\.\//, "").replace(/^\/+/, "");
    if (!clean.endsWith(".spin")) return null;
    const keys = Object.keys(options.files).filter((key) => key.endsWith(".spin")).sort();
    if (clean in options.files) return clean;
    const joined =
      importer === undefined || importer.startsWith("\0")
        ? clean
        : resolve(dirname(importer.replace(/\\/g, "/")), clean)
            .replace(/^\/+/, "")
            .split("/")
            .join("/");
    for (const key of keys) {
      if (key === joined || joined.endsWith(`/${key}`) || key.endsWith(`/${joined}`)) return key;
    }
    return null;
  }

  /** Snapshot `.spin` source compiled to its registration module. */
  function spinModuleSource(key: string): string {
    const source = options.files[key]!;
    const code = resolveIncludesSync(source, key, (target) => {
      const clean = target.replace(/^\.\//, "").replace(/^\/+/, "");
      return options.files[clean] ?? options.files[target] ?? "";
    });
    const dir = key.split("/").slice(0, -1).join("/");
    let actions = "";
    const names: string[] = [];
    const toKebab = (name: string): string =>
      name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    let ancestor = dir;
    for (let depth = 0; depth < 4 && ancestor !== ""; depth++) {
      const found = Object.keys(options.files)
        .filter((k) => k.startsWith(`${ancestor}/actions/`) && k.endsWith(".action.ts"))
        .sort();
      if (found.length > 0) {
        for (const file of found) {
          const mod = `${"../".repeat(depth)}./actions/${file.split("/").pop()!}`.replace(
            /^\.\//,
            "./",
          );
          const spec = mod.startsWith("./") ? mod : `./${mod}`;
          for (const name of [...options.files[file]!.matchAll(/export const (\w+)/g)].map(
            (m) => m[1]!,
          )) {
            const alias = `${name}_${names.length}`;
            actions += `import { ${name} as ${alias} } from ${JSON.stringify(spec)};\n`;
            names.push(`${JSON.stringify(name)}: ${alias}`);
            const kebab = toKebab(name);
            if (kebab !== name) names.push(`${JSON.stringify(kebab)}: ${alias}`);
          }
        }
        break;
      }
      ancestor = ancestor.split("/").slice(0, -1).join("/");
    }
    const tag = tagForComponentSource(
      key,
      options.componentsDir ?? `${PROJECT_DIR}/components`,
      options.elementPrefix ?? PROJECT_DIR,
    );
    return transformMarkup(code, {
      id: key,
      tag,
      actions: { imports: actions, entries: names },
    });
  }

  function dsPrimitiveSource(id: string): string | null {
    const clean = id.replace(/^\.\//, "").replace(/^\/+/, "");
    if (
      !new RegExp(
        `(^|/)${escapeRegExp(options.themesDir ?? PROJECT_DIR)}/primitives/[\\w-]+\\.primitive\\.ts$`,
      ).test(clean)
    ) return null;
    return options.files[clean] ?? null;
  }

  return {
    name: "spin-vent",
    resolveId(id: string, importer?: string) {
      const prefix = options.specifierPrefix ?? PROJECT_DIR;
      if (
        id === "spin.css" ||
        id === `${PROJECT_DIR}/styles.css` ||
        id === `${prefix}/styles.css`
      ) {
        return VIRTUAL_ID;
      }
      if (id === `${prefix}/tokens` || id === `${PROJECT_DIR}/tokens`) return VIRTUAL_TOKENS;
      if (id === `${prefix}/primitives` || id === `${PROJECT_DIR}/primitives`) return VIRTUAL_PRIMITIVES;
      if (id === `${prefix}/icons` || id === `${PROJECT_DIR}/icons`) return VIRTUAL_ICONS;
      if (id === `${prefix}/components` || id === `${PROJECT_DIR}/components`) return VIRTUAL_COMPONENTS;
      const spinKey = spinKeyFor(id, importer);
      if (spinKey !== null) return `/${spinKey}`;
      if (dsPrimitiveSource(id) !== null) return `/${id.replace(/^\.\//, "").replace(/^\/+/, "")}`;
      const cleanId = id.split("?")[0] ?? id;
      if (cleanId.endsWith("/styles.css") || cleanId === "styles.css") {
        // Rooted at `/` so resolution never consults a working directory.
        const base =
          importer === undefined || importer.startsWith("\0")
            ? "/"
            : `/${dirname(importer.replace(/\\/g, "/")).replace(/^\.\//, "").replace(/^\/+/, "")}`;
        if (resolve(base, cleanId) === `/${PROJECT_DIR}/${STYLES_FILENAME}`) {
          return VIRTUAL_ID;
        }
      }
      return null;
    },
    load(id: string) {
      const cleanId = id.split("?")[0] ?? id;
      if (id === VIRTUAL_ID || cleanId === VIRTUAL_ID) return generate();
      if (id === VIRTUAL_TOKENS || cleanId === VIRTUAL_TOKENS) return tokensModule();
      if (id === VIRTUAL_PRIMITIVES || cleanId === VIRTUAL_PRIMITIVES) return primitivesModule();
      if (id === VIRTUAL_ICONS || cleanId === VIRTUAL_ICONS) return iconsModule();
      if (id === VIRTUAL_COMPONENTS || cleanId === VIRTUAL_COMPONENTS) {
        return renderComponentsModule(
          Object.keys(options.files).filter((key) => key.endsWith(".spin")).sort(),
        );
      }
      const spinKey = spinKeyFor(cleanId);
      if (spinKey !== null) return spinModuleSource(spinKey);
      return dsPrimitiveSource(id);
    },
  };
}
