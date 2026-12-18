import type { ContentOptions } from "@spinjs/build";
import type { TokenRead } from "@spinjs/spinnaret";
import type { ThemeDocument } from "@spinjs/theme";
import {
  foreignFiles,
  PROJECT_DIR,
  resolveProjectDir,
} from "@spinjs/server/project";

import type { SpinIntegration } from "@spinjs/server/project";

export interface SpinPluginOptions {
  /**
   * The documents to serve verbatim. Omitted, the project serves the brand
   * layer its integration declares, forked by `spin/<brand>/` on disk. The
   * overlay overrides whichever set is in play while the studio is open.
   */
  readonly themes?: Record<string, ThemeDocument>;
  /**
   * The project's integration: an explicit value, a module path, or omitted
   * to auto-discover `spin.{ts,mts,js,mjs}` at the project root (falling
   * back to the embedded `spin/` directory). The integration supplies the
   * design system's themes, component directories, governance scope, and
   * strictness. Explicit `themes` still win when provided.
   */
  readonly config?: string | SpinIntegration;
  /** What to scan. See `ContentOptions`. */
  readonly content?: ContentOptions;
  /**
   * Source converters keyed by extension including the dot (e.g. `.mdx`):
   * each returns line-faithful JS for `ui()` scanning, so keep the source's
   * line breaks. A converter overrides the built-in for its extension.
   */
  readonly converters?: Readonly<Record<string, (source: string, path: string) => string>>;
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
  /**
   * Scan the toolchain's example and taxonomy modules as content. Default
   * false: apps spend only their own sources. Pass `true` for apps that
   * render the element gallery from data.
   */
  readonly examples?: boolean;
  /**
   * Set by the `spin.vite()` composition when the components stage is
   * present. The isolated preview stage imports `spin/components` only
   * when it is; a preset-only app's stage imports just the stylesheet.
   * Internal: app configs never set this.
   */
  readonly componentsStage?: boolean;
  /** @internal Private workbench: publish evidence only from the actual project build. */
  readonly inspection?: {
    module?: string;
    publish(snapshot: {
      reads: readonly TokenRead[];
      themes: Record<string, ThemeDocument>;
      palettes: Record<string, ThemeDocument>;
      spacings: Record<string, ThemeDocument>;
    }): void;
  };
  /**
   * Mount the Studio and its API on the dev server. Default true; `false`
   * disables the mount and the launcher entirely.
   */
  readonly studio?: boolean;
  /**
   * Override the Studio mount — a custom root or studio directory.
   * Omitted, the plugin mounts its own API at the resolved project root.
   * Receives the server, the project root the plugin resolved, and the
   * default mount, so a host can serve its own assets beside the API.
   * Returning `false` explicitly skips the default; otherwise the custom
   * mount owns the decision.
   */
  readonly mount?: (host: {
    server: unknown;
    root: string;
    mountDefault(): void;
  }) => boolean | void;
  /**
   * Where the mounted app lives. The workbench script and its assets are
   * served under it, so the launcher and the mount cannot disagree about
   * the address.
   */
  readonly apiBase?: string;
  /**
   * Address of a studio running on its own dev server, for the workbench's
   * advanced-editor hand-off.
   *
   * A built bundle has no hot reload, so working on the studio itself
   * against a host app is a rebuild, a restart and a cache clear per edit.
   * Pointing this at a studio dev server lets that server keep its modules.
   * The launcher itself always loads the bundle mounted beside the API; it
   * never loads workbench modules from this origin.
   */
  readonly studioUrl?: string;
  /**
   * Inject the overlay launcher into the app's document. Default true.
   * `studio: false` disables the launcher too — there is no mounted app
   * for it to open.
   */
  readonly launcher?: boolean;
  /**
   * Custom-element prefix for project components. Defaults to the
   * integration's prefix, else the sanitized project `package.json` name,
   * else `"app"`.
   */
  readonly prefix?: string;
  /**
   * Import prefix of the generated design-system modules. Explicit wins
   * over the integration's `specifierPrefix`; absent, per-brand `<brand>-ui`.
   */
  readonly specifierPrefix?: string;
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
 * Warn about code files inside the themes directory.
 *
 * A themes directory holds DTCG JSON, `styles.css`,
 * and `icons/` — a `.ts`, `.tsx`, `.js`, or `.mjs` file inside it is a
 * project file in the wrong place. Said aloud on every generate, the way
 * the strict gate reports, so it moves out.
 */
export async function warnForeignFiles(root: string): Promise<void> {
  const resolved = await resolveProjectDir(root, PROJECT_DIR, "themes").catch(() => null);
  if (resolved === null || resolved.file) return;
  for (const file of foreignFiles(resolved.path)) {
    console.warn(
      `[spin] ${file} is code inside the themes directory: themes hold DTCG JSON, styles.css, and icons/ — move it out.`,
    );
  }
}
