/** Filesystem-free stylesheet plugin for sandboxed bundlers. */

import { basename, dirname, resolve } from "node:path";
import { createGenerator, type Preset, type UserShortcuts } from "@unocss/core";
import {
  checkStrictClasses,
  joinContent,
  scanFileMap,
  type ContentMap,
  type ContentOptions,
} from "@spinjs/build";
import {
  PRIMITIVE_SHEETS,
  spinPreset,
  transformSheetToClassMode,
  validatePrimitiveOwnership,
  type PrimitiveStyleSource,
} from "@spinjs/preset";
import {
  parseStylesEntry,
  PRIMITIVES_DIR,
  PROJECT_DIR,
  SHORTCUTS_FILENAME,
  STYLES_FILENAME,
} from "@spinjs/server/project";
import type { ThemeDocument } from "@spinjs/theme";
import { defaultIconsPreset } from "./icons-preset.ts";
import { compileRecipesSheet, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache } from "@spinjs/spinnaret";
import { catalogUtilities, type StyleTrack } from "./project-sources.ts";

/** The virtual stylesheet id, shared with the node stage. */
const VIRTUAL_ID = "/__uno.css";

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
  /** The project's own shortcuts, overlaid on `spin/shortcuts.json`. */
  readonly shortcuts?: UserShortcuts;
  /** What to scan. Defaults to every snapshotted file. */
  readonly content?: ContentOptions;
  /** Fail the build on classes the theme cannot produce. */
  readonly strictClasses?: boolean;
  /**
   * Safelist the catalog so a utility named only as data still resolves.
   * Default: emission is scoped to the snapshot.
   */
  readonly safelist?: boolean;
  /** Presets to compose alongside ours — icons are the usual reason. */
  readonly presets?: readonly Preset[];
  /** Register the default icon collections. Default true. */
  readonly icons?: boolean;
  /** Which stylesheet tracks to emit. Default `"both"`. Output only; gates judge sources either way. */
  readonly track?: StyleTrack;
}

/**
 * The shortcuts a snapshot serves: the file's table, overlaid by the option.
 *
 * Same merge as the node stage; same refusal on an unreadable table, minus
 * the `spin.ts` tail — there is no integration file to scope through here.
 */
function ventShortcuts(
  files: Readonly<Record<string, string>>,
  option: UserShortcuts | undefined,
): UserShortcuts | undefined {
  const path = `${PROJECT_DIR}/${SHORTCUTS_FILENAME}`;
  const text = files[path];
  if (text === undefined) return option;
  const invalid = `[spin] ${path} is invalid: expected {"name": "classes"} — fix it or remove it.`;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(invalid);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(invalid);
  }
  const table: Record<string, string> = {};
  for (const [name, value] of Object.entries(parsed)) {
    if (typeof value !== "string" || value.trim() === "") throw new Error(invalid);
    table[name] = value;
  }
  if (Object.keys(table).length === 0) return option;
  if (option === undefined) return table;
  return { ...table, ...option } as UserShortcuts;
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
 * consumes: `spin/styles.css` (and its `spin.css`/`uno.css` aliases)
 * resolves to the virtual sheet, whose bytes are generated from `files`.
 * Everything on this path is pure string work — `node:path` for math,
 * never `node:fs` — so CDN stubbing cannot break it.
 *
 * Sandbox scope, by construction: no `.spin` compilation (sources still
 * contribute their classes to the scan), no `spin.ts` integration, no
 * project dts, no raw-CSS import refusal. The strict gate still judges
 * every worn class.
 */
export function spinVent(options: SpinVentOptions): SpinVentPlugin {
  let cachedIcons: Preset | null | undefined;
  const recipesCache = createProjectCache();
  /** The sheet for this snapshot: the node stage's generate, map-backed. */
  async function generate(): Promise<string> {
    const themes = options.themes;
    const shortcuts = ventShortcuts(options.files, options.shortcuts);

    const content = options.content ?? {};
    const contentFiles = scanFileMap(options.files, {
      filesystem: content.filesystem ?? ["**/*"],
      ...(content.pipeline === undefined ? {} : { pipeline: content.pipeline }),
    });
    const sources = joinContent(contentFiles);

    const stylesLabel = `${PROJECT_DIR}/${STYLES_FILENAME}`;
    const entryCss = options.files[stylesLabel];
    const primitiveSources = new Map<string, PrimitiveStyleSource>();
    const primitiveStyles: PrimitiveStyleSource[] = [];
    const localPrimitiveRoots = new Set<string>();
    const addLocalSheet = (file: string): void => {
      const name = file.slice(0, -".css".length);
      const key = `${PROJECT_DIR}/${PRIMITIVES_DIR}/${file}`;
      const css = options.files[key];
      if (css === undefined) {
        throw new Error(`${stylesLabel}: missing local sheet "${file}" — add it at ${key}`);
      }
      const [issue] = validatePrimitiveOwnership(name, css, PRIMITIVE_SHEETS);
      if (issue !== undefined) throw new Error(`${key}: ${issue.message}`);
      if (css.trim().length === 0) return;
      primitiveSources.set(name, { root: name, css });
      localPrimitiveRoots.add(name);
    };
    const localPrefix = `${PROJECT_DIR}/${PRIMITIVES_DIR}/`;
    const localSheets = Object.keys(options.files)
      .filter(
        (key) =>
          key.startsWith(localPrefix) &&
          key.endsWith(".css") &&
          !key.slice(localPrefix.length).includes("/"),
      )
      .map((key) => key.slice(localPrefix.length))
      .sort();
    for (const file of localSheets) addLocalSheet(file);

    let presetPrimitives: string[] | boolean | undefined;
    let presetPrimitiveMode: "tag" | "class" | undefined;
    let omitLayers: readonly ("reset" | "theme")[] | undefined;
    let emitUtilities = true;

    if (entryCss !== undefined) {
      const parsedEntry = parseStylesEntry(entryCss);
      const omitted: ("reset" | "theme")[] = [];
      if (!parsedEntry.reset) omitted.push("reset");
      if (!parsedEntry.theme) omitted.push("theme");
      omitLayers = omitted;
      emitUtilities = parsedEntry.utilities;
      if (parsedEntry.unknownImports.length > 0) {
        throw new Error(
          `${stylesLabel}: unsupported @import "${parsedEntry.unknownImports[0]}" — only @spinjs/dev/* stylesheets and local ./primitives/*.css sheets are allowed`,
        );
      }
      if (parsedEntry.extraCss.length > 0) {
        throw new Error(
          `${stylesLabel} is the import manifest — move CSS rules into ${PROJECT_DIR}/primitives/<name>.css and @import it`,
        );
      }
      for (const spec of parsedEntry.localImports) {
        addLocalSheet(basename(spec));
      }
      if (
        parsedEntry.primitivesBarrel !== null &&
        (parsedEntry.shippedTag.length > 0 || parsedEntry.shippedClass.length > 0)
      ) {
        throw new Error(
          `${stylesLabel}: a barrel primitives import cannot be combined with per-primitive imports — use either the barrel or named primitive sheets`,
        );
      }
      if (parsedEntry.primitivesBarrel !== null) {
        presetPrimitiveMode = parsedEntry.primitivesBarrel;
      } else if (parsedEntry.shippedTag.length === 0 && parsedEntry.shippedClass.length === 0) {
        presetPrimitives = false;
      } else if (parsedEntry.shippedClass.length === 0) {
        presetPrimitives = [...new Set(parsedEntry.shippedTag)];
      } else if (parsedEntry.shippedTag.length === 0) {
        presetPrimitives = [...new Set(parsedEntry.shippedClass)];
        presetPrimitiveMode = "class";
      } else {
        presetPrimitives = [...new Set(parsedEntry.shippedTag)];
        for (const name of parsedEntry.shippedClass) {
          const shipped = PRIMITIVE_SHEETS[name];
          if (shipped === undefined) {
            throw new Error(`${stylesLabel}: unknown primitive "${name}"`);
          }
          primitiveSources.set(name, {
            root: name,
            css: transformSheetToClassMode(shipped.css, name),
          });
        }
      }
    }
    primitiveStyles.push(...primitiveSources.values());

    const safelist = [
      ...(options.safelist === true && emitUtilities ? catalogUtilities(themes) : []),
      ...localPrimitiveRoots,
    ];
    const iconsPreset = defaultIconsPreset(options, cachedIcons);
    cachedIcons = iconsPreset;
    const generator = await createGenerator({
      envMode: "build",
      outputToCssLayers: {
        cssLayerName: (layer) => (layer === "default" ? "utilities" : layer),
      },
      presets: [
        ...(iconsPreset !== null ? [iconsPreset] : []),
        ...(options.presets ?? []),
        spinPreset({
          themes,
          shortcuts,
          primitives: presetPrimitives,
          omitLayers,
          emitUtilities,
          ...(presetPrimitiveMode !== undefined ? { primitiveMode: presetPrimitiveMode } : {}),
          ...(primitiveStyles.length > 0 ? { primitiveStyles } : {}),
        }),
      ],
      safelist: safelist.length > 0 ? safelist : undefined,
    });
    const result = await generator.generate(sources);
    const shortcutIcons = new Set<string>();
    for (const value of Object.values(shortcuts ?? {})) {
      const parts =
        typeof value === "string" ? value.split(/\s+/) : Array.isArray(value) ? value : [];
      for (const part of parts) {
        if (typeof part === "string" && part.split(":").at(-1)?.startsWith("i-")) {
          shortcutIcons.add(part);
        }
      }
    }
    const shortcutMatches =
      shortcutIcons.size === 0
        ? new Set<string>()
        : (await generator.generate(shortcutIcons)).matched;
    // Absolute keys under a root of `/`: the gate stays pure string math,
    // never resolving a relative path against a working directory.
    const strictFiles: ContentMap = new Map();
    for (const [key, text] of contentFiles) {
      strictFiles.set(`/${key.replace(/^\.\//, "").replace(/^\/+/, "")}`, text);
    }
    await checkStrictClasses({
      files: strictFiles,
      matched: new Set([...result.matched, ...shortcutMatches]),
      themes,
      shortcuts,
      strict: options.strictClasses,
      envMode: "build",
      root: "/",
      report: (message) => console.warn(message),
    });
    const recipes = compileRecipesSheet({
      files: { ...options.files },
      themes,
      emitReset: !(omitLayers ?? []).includes("reset"),
      cache: recipesCache,
    });
    throwOrReportRecipes(recipes.diagnostics, {
      strict: options.strictClasses,
      envMode: "build",
      report: (message) => console.warn(message),
    });
    if (options.track === "recipes") return recipes.css;
    if (options.track === "preset") return result.css;
    return result.css + recipes.css;
  }

  return {
    name: "spin-vent",
    resolveId(id: string, importer?: string) {
      if (id === "uno.css" || id === "spin/styles.css" || id === "spin.css") {
        return VIRTUAL_ID;
      }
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
      return null;
    },
  };
}
