/**
 * A configured themes/components value, resolved to a filesystem path.
 * Invariant: specifier-looking values are refused — shared trees arrive
 * through `extends` as imported values, never as paths.
 */

/** A resolved directory: the path, and whether it is one file. */
export interface ResolvedDir {
  readonly path: string;
  readonly file: boolean;
}

/**
 * Local paths resolve against the root; absolute paths are preserved. A value
 * naming one file resolves to that file as the whole tree, and a missing
 * value still resolves to its local path so `init` can create it.
 */
export async function resolveProjectDir(
  root: string,
  value: string,
  kind: "themes" | "components",
): Promise<ResolvedDir> {
  void kind;
  const { isAbsolute, join, resolve } = await import("node:path");
  const { stat } = await import("node:fs/promises");
  const path = resolve(root, value);
  try {
    return { path, file: (await stat(path)).isFile() };
  } catch {
    // Missing path: local (`init` creates it) unless the value looks like a specifier.
    if (isAbsolute(value)) return { path, file: false };
    const first = value.split("/")[0] ?? "";
    let specifier = value.startsWith("@");
    if (!specifier && first !== "") {
      try {
        await stat(join(root, "node_modules", first));
        specifier = true;
      } catch {
        specifier = false;
      }
    }
    if (specifier) {
      throw new Error(`[spin] shared trees arrive through extends, not paths: '${value}'`);
    }
    return { path, file: false };
  }
}
