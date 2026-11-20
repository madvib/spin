import type { Preset, UserShortcuts } from "@unocss/core";
import type { ContentOptions } from "@spinjs/build";
import { describeCatalog } from "@spinjs/preset";
import {
  foreignFiles,
  readProjectShortcutsFile,
  resolveProjectDir,
} from "@spinjs/server/project";
import { parseTokens, type ThemeDocument } from "@spinjs/theme";

import type { SpinIntegration } from "@spinjs/server/project";

export interface SpinPluginOptions {
  /**
   * The documents to serve verbatim. Omitted, the project serves the brand
   * layer (`extends.themes`), forked by `spin/*.json` at its root. The
   * overlay overrides whichever set is in play while the studio is open.
   */
  readonly themes?: Record<string, ThemeDocument>;
  /**
   * The project's integration: an explicit value, a module path, or omitted
   * to auto-discover `spin.{ts,mts,js,mjs}` at the project root (falling
   * back to the embedded `spin/` directory). The integration supplies the
   * design system's themes, shortcuts, component directory, governance
   * scope, and strictness. Explicit `themes`, `extends`, `shortcuts`, and
   * `componentsDir` options still win when provided.
   */
  readonly config?: string | SpinIntegration;
  /**
   * The shared brand this project builds on: theme documents as imported
   * values plus the brand's components directory. `componentsDir` here is
   * an absolute path or one relative to the consumer root, exactly like
   * the top-level option — the plugin never guesses package internals.
   */
  readonly extends?: {
    readonly themes?: Record<string, ThemeDocument>;
    readonly palettes?: Record<string, ThemeDocument>;
    readonly spacings?: Record<string, ThemeDocument>;
    readonly componentsDir?: string;
  };
  /** Presets to compose alongside ours — icons are the usual reason. */
  readonly presets?: readonly Preset[];
  /**
   * Register @unocss/preset-icons with the shipped iconify collections. Default true.
   *
   * The five `@iconify-json/*` collections travel in `dependencies`, so the
   * loader reads them from the consumer's own install rather than fetching
   * over the network — a class the app writes (`i-lucide-folder`) resolves
   * to a glyph in an offline build. Each collection loads lazily, so only
   * referenced collections are parsed. Set false to opt out; an explicit
   * `@unocss/preset-icons` entry in `presets` wins over this one.
   */
  readonly icons?: boolean;
  /**
   * The project's own shortcuts — Uno's `shortcuts` option, unchanged.
   *
   * A shortcut is a named composition: one class that stands for a set of
   * utilities. Static compositions live in `spin/shortcuts.json` beside
   * the brands — the build compiles them and the lint judges them from
   * the one table. This option overlays that table for what JSON cannot
   * spell (shortcuts as functions), and wins on collision.
   *
   * What shortcuts spend is still the theme's: a shortcut that says
   * `gap-4` spends the theme's spacing step, so a theme that prefers
   * roomier sections sets it once.
   */
  readonly shortcuts?: UserShortcuts;
  /** What to scan. See `ContentOptions`. */
  readonly content?: ContentOptions;
  /**
   * Fail the build on classes the theme cannot produce. Default: a
   * production build throws and lists every unknown class with the file
   * that names it; the dev server logs the same payload and keeps
   * serving. Pass `false` to restore silence exactly. Computed class
   * names the scanner cannot see are out of scope: only extractor-visible
   * literals (class attributes, ternary arms, class-list keys) are
   * checked.
   */
  readonly strictClasses?: boolean;
  /** Safelist the catalog so a utility named only as data still resolves. */
  readonly safelist?: boolean;
  /**
   * Mount the Studio and its API on the dev server. Default true; `false`
   * disables the mount and the launcher entirely.
   */
  readonly studio?: boolean;
  /**
   * Override the Studio mount — a custom root or studio directory.
   * Omitted, the plugin mounts its own API at the resolved project root.
   * Receives the server and the project root the plugin resolved, so the
   * mount can point filesystem procedures at the project.
   */
  readonly mount?: (
    host: { server: unknown; root: string },
  ) => void;
  /**
   * Where the mounted app lives. The overlay script the plugin injects has
   * to dial it, so the two halves cannot disagree about the address.
   */
  readonly apiBase?: string;
  /**
   * A studio running on its own dev server, loaded by the overlay instead of
   * the bundle mounted beside the API.
   *
   * A built bundle has no hot reload, so working on the studio itself
   * against a host app is a rebuild, a restart and a cache clear per edit.
   * Pointing this at a studio dev server lets that server keep its modules,
   * and the iframe loads it across origins — the same `?app=` arrangement the
   * two-server studio already uses. Absent, the mounted bundle is used, which
   * is what a consumer without a studio checkout wants.
   */
  readonly studioUrl?: string;
  /**
   * Inject the overlay launcher into the app's document. Default true.
   * `studio: false` disables the launcher too — there is no mounted app
   * for it to open.
   */
  readonly launcher?: boolean;
  /**
   * Project directory holding theme documents, resolved against the
   * project root. Default `"spin"`. Local paths only — shared trees
   * arrive through `extends`, never through this path.
   */
  readonly themesDir?: string;
  /**
   * Project directory holding user-authored `.spin` components, resolved
   * against the project root. Default `"spin/components"`. Local paths
   * only — shared trees arrive through `extends`, never through this
   * path.
   */
  readonly componentsDir?: string;
  /**
   * Custom-element prefix for files under `componentsDir`. Defaults to the
   * sanitized project `package.json` name, else `"app"`.
   */
  readonly prefix?: string;
}

/**
 * Every utility the catalog names across the given documents.
 *
 * The reference app's rail and swatch pages choose their class from the
 * catalog at runtime, so the scanner never sees them; without this the
 * specimen renders unstyled.
 */
export function catalogUtilities(documents: Record<string, ThemeDocument>): string[] {
  const names = new Set<string>();
  for (const document of Object.values(documents)) {
    const parsed = parseTokens(
      document as Parameters<typeof parseTokens>[0],
    );
    if (parsed.ok) {
      for (const section of describeCatalog(parsed.tree)) {
        for (const utility of section.utilities) names.add(utility);
      }
    }
  }
  return [...names];
}

/**
 * The themes a project serves: the brand layer, forked by local brands of
 * the same name.
 *
 * Fork-by-name, later wins: a `spin/<brand>/` directory named after a brand
 * theme replaces it for that project, and local-only names sit beside
 * the brand. The daemon answers from the same merge, so the studio
 * lists what the app renders.
 */
export function projectThemes(
  brand: Record<string, ThemeDocument>,
  local: Record<string, ThemeDocument>,
): Record<string, ThemeDocument> {
  return { ...brand, ...local };
}

/**
 * The shortcuts a project serves: the file's table, overlaid by the option.
 *
 * `shortcuts.json` beside the brands is the home for static compositions —
 * the build compiles them and the lint judges them from the one table. The
 * `shortcuts` option overlays it for what JSON cannot spell (shortcuts as
 * functions), and wins on collision: explicit code beats the file, so a
 * project that keeps both changes nothing by adding the file.
 *
 * A file that does not parse is an author error, said aloud: the build
 * refuses rather than compiling half a table.
 */
export async function projectShortcuts(
  root: string,
  themesDir: string | undefined,
  option: UserShortcuts | undefined,
  base?: Record<string, string>,
): Promise<UserShortcuts | undefined> {
  const resolved = await resolveProjectDir(root, themesDir ?? "spin", "themes").catch(() => null);
  const declared = resolved === null || resolved.file
    ? { shortcuts: {}, unreadable: false }
    : readProjectShortcutsFile(resolved.path);
  if (declared.unreadable) {
    throw new Error(
      declared.error ??
        `[spin] ${resolved === null ? themesDir ?? "spin" : resolved.path}/shortcuts.json is invalid: expected {"name": "classes"} — fix it or remove it.`,
    );
  }
  const names = Object.keys(declared.shortcuts);
  const fileTable: Record<string, string> = {};
  for (const name of names) {
    fileTable[name] = declared.shortcuts[name]?.join(" ") ?? "";
  }
  const table = { ...base, ...fileTable };
  if (Object.keys(table).length === 0) return option;
  if (option === undefined) return table;
  return { ...table, ...option } as UserShortcuts;
}

/**
 * Warn about code files inside the themes directory.
 *
 * A themes directory holds DTCG JSON, `config.json`, `shortcuts.json`,
 * and `icons/` — a `.ts`, `.tsx`, `.js`, or `.mjs` file inside it is a
 * project file in the wrong place. Said aloud on every generate, the way
 * the strict gate reports, so it moves out.
 */
export async function warnForeignFiles(root: string, themesDir: string | undefined): Promise<void> {
  const resolved = await resolveProjectDir(root, themesDir ?? "spin", "themes").catch(() => null);
  if (resolved === null || resolved.file) return;
  for (const file of foreignFiles(resolved.path)) {
    console.warn(
      `[spin] ${file} is code inside the themes directory: themes hold DTCG JSON, config.json, shortcuts.json, and icons/ — move it out.`,
    );
  }
}
