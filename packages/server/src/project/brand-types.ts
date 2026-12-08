/**
 * The project's generated brand types: `spin/tokens.d.ts` on disk.
 *
 * The bundler owns the content (it merges the project's themes) and the
 * server owns the write: the plugin computes, this module persists. The
 * file is gitignored and regenerated deterministically on every dev and
 * build start, so a stale copy never survives a restart.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Write the brand types module for a project root. */
export async function writeBrandTypes(root: string, dts: string): Promise<string> {
  const dir = join(root, "spin");
  await mkdir(dir, { recursive: true });
  const path = join(dir, "tokens.d.ts");
  await writeFile(path, dts, "utf8");
  return path;
}
