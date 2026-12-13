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
import { primitiveDefinitions } from "@spinjs/primitives/definitions";
import { compileRecipesSheet, throwOrReportRecipes } from "./recipes-sheet.ts";
import { createProjectCache, setParseSync, type ParseSyncImpl } from "@spinjs/spinnaret";

/** The virtual stylesheet id, shared with the node stage. */
const VIRTUAL_ID = "/__uno.css";
const VIRTUAL_TOKENS = "/__spin_tokens.ts";
const VIRTUAL_PRIMITIVES = "/__spin_primitives.ts";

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
   * The oxc parser for usage proofing: pass the wasm build's `parseSync`
   * in browser realms. Absent: whatever parser the host already installed
   * (Node entries install the native build).
   */
  readonly parseSync?: ParseSyncImpl;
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
      cache: recipesCache,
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
        `spinVent: themes is empty — ${options.specifierPrefix ?? "spin"}/tokens needs at least one theme document`,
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
    const names = primitiveDefinitions().map((entry) => entry.name);
    return `export { ${names.join(", ")} } from "@spinjs/runtime/primitives";\n`;
  }

  return {
    name: "spin-vent",
    resolveId(id: string, importer?: string) {
      const prefix = options.specifierPrefix ?? "spin";
      if (
        id === "uno.css" ||
        id === "spin.css" ||
        id === "spin/styles.css" ||
        id === `${prefix}/styles.css`
      ) {
        return VIRTUAL_ID;
      }
      if (id === `${prefix}/tokens` || id === "spin/tokens") return VIRTUAL_TOKENS;
      if (id === `${prefix}/primitives` || id === "spin/primitives") return VIRTUAL_PRIMITIVES;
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
      return null;
    },
  };
}
