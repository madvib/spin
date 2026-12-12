/**
 * The pure half of content scanning: glob matching over a file map.
 *
 * No filesystem, no Node imports — sandbox hosts (vent) bundle this module
 * directly. The disk walk (`scanContent`, `globFiles`) stays in content.ts.
 */

/**
 * `{a,b}` -> `["a", "b"]`. Deliberately flat: nested groups are not expanded.
 */
export function expandBraces(pattern: string): string[] {
  const open = pattern.indexOf("{");
  if (open === -1) return [pattern];
  const close = pattern.indexOf("}", open);
  if (close === -1) return [pattern];
  const head = pattern.slice(0, open);
  const tail = pattern.slice(close + 1);
  const alternatives = pattern.slice(open + 1, close).split(",");
  const expanded = alternatives.flatMap((alt) =>
    expandBraces(`${head}${alt}${tail}`)
  );
  return expanded.flatMap((value) => expandBraces(value));
}

/**
 * What to scan for style calls, expressed as data.
 *
 * `spin()` reads it, so the content pipeline moves with the plugin.
 */
export interface ContentOptions {
  /**
   * File globs to scan. Relative globs resolve against `root`; absolute ones
   * are used as given. Brace groups (`{tsx,ts}`) expand to one glob each.
   */
  readonly filesystem?: readonly string[];
  /**
   * Which file types the pipeline will extract from. A file whose path
   * matches no pattern is not scanned — which is how `.examples.ts` reaches
   * the generator in a spin app.
   */
  readonly pipeline?: {
    readonly include?: readonly RegExp[];
    /** Paths matching here are never scanned, even when included above. */
    readonly exclude?: readonly RegExp[];
  };
}

/** One source per file, keyed by path. */
export type ContentMap = Map<string, string>;

/**
 * One path segment as a matcher: `*` crosses anything but a separator, `?`
 * one character. Everything else is literal.
 */
export function segmentMatcher(segment: string): RegExp {
  const source = [...segment]
    .map((char) => (char === "*" ? "[^/]*" : char === "?" ? "[^/]" : escapeRegExp(char)))
    .join("");
  return new RegExp(`^${source}$`);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The keys a glob admits, matched against a file map instead of the disk.
 *
 * Same segment language as `globFiles` (`**` descends, `*` and `?`
 * stay in one segment), evaluated over key paths. One deliberate
 * divergence: a trailing `**` matches the files beneath it, where the
 * disk walk's directory candidates match nothing — every real config ends
 * its patterns in a filename segment, where the two agree.
 */
export function matchFiles(keys: Iterable<string>, pattern: string): string[] {
  const segments = pattern.split("/").filter((part) => part.length > 0);
  const out: string[] = [];
  for (const key of keys) {
    const parts = key.split("/").filter((part) => part.length > 0);
    if (matchSegments(segments, parts)) out.push(key);
  }
  return out;
}

function matchSegments(pattern: readonly string[], parts: readonly string[]): boolean {
  if (pattern.length === 0) return parts.length === 0;
  const [head, ...rest] = pattern as [string, ...string[]];
  if (head === "**") {
    for (let skip = 0; skip <= parts.length; skip++) {
      if (matchSegments(rest, parts.slice(skip))) return true;
    }
    return false;
  }
  return (
    parts.length > 0 &&
    segmentMatcher(head).test(parts[0] as string) &&
    matchSegments(rest, parts.slice(1))
  );
}

/**
 * True when a path matches no include pattern.
 *
 * The regexes are matched against the path as written, not the basename,
 * so a project whose sources live under `src/` behaves as unintuitively as
 * the pipeline it replaces would.
 */
export function isIncluded(
  path: string,
  include: readonly RegExp[],
  exclude: readonly RegExp[] = [],
): boolean {
  if (exclude.some((pattern) => pattern.test(path))) return false;
  if (include.length === 0) return true;
  return include.some((pattern) => pattern.test(path));
}

/**
 * Read every file the globs admit from a snapshot instead of the disk.
 *
 * The sandbox twin of `scanContent`: same `filesystem` patterns,
 * same pipeline include/exclude, but the bytes come from the caller's map
 * and no filesystem call is made. Key order is snapshot order, which is
 * what {@link joinContent} emits utilities in.
 */
export function scanFileMap(
  snapshot: Readonly<Record<string, string>>,
  options: ContentOptions,
): ContentMap {
  const include = options.pipeline?.include ?? [];
  const exclude = options.pipeline?.exclude ?? [];
  const files: ContentMap = new Map();
  const keys = Object.keys(snapshot);
  for (const pattern of options.filesystem ?? []) {
    for (const glob of expandBraces(pattern)) {
      for (const key of matchFiles(keys, glob)) {
        if (!files.has(key) && isIncluded(key, include, exclude)) {
          files.set(key, snapshot[key] as string);
        }
      }
    }
  }
  return files;
}

/**
 * The scan as one string, in the order the glob walk produced it.
 *
 * The order is load-bearing, not incidental: Uno emits a rule where it
 * first met the class, so the walk's order is the sheet's order, and the
 * sheet's order is what decides which of two conflicting utilities on one
 * element wins. Sorting the paths would produce a deterministic sheet that
 * resolves those conflicts differently than this project's app does today,
 * which is a silent visual change for the sake of a nicer key.
 */
export function joinContent(files: ContentMap): string {
  return [...files.keys()].map((path) => files.get(path)!).join("\n");
}
