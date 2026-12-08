/**
 * The project's generated brand files: `spin/tokens.d.ts` and friends.
 *
 * The bundler owns the content (it merges the project's themes) and the
 * server owns the write: the plugin computes, this module persists. Files
 * are gitignored and regenerated deterministically on every dev and build
 * start, so a stale copy never survives a restart.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Write a generated file under the project's `spin/` directory. */
export async function writeBrandFile(root: string, file: string, content: string): Promise<string> {
  const dir = join(root, "spin");
  await mkdir(dir, { recursive: true });
  const path = join(dir, file);
  await writeFile(path, content, "utf8");
  return path;
}

/** Write the brand types module for a project root. */
export async function writeBrandTypes(root: string, dts: string): Promise<string> {
  return writeBrandFile(root, "tokens.d.ts", dts);
}
