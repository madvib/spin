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

/** Write a generated file into the themes directory (`spin/` or the DS's equivalent). */
export async function writeBrandFile(
  themesDir: string,
  file: string,
  content: string,
): Promise<string> {
  await mkdir(themesDir, { recursive: true });
  const path = join(themesDir, file);
  await writeFile(path, content, "utf8");
  return path;
}

/** Write the brand types module into the themes directory. */
export async function writeBrandTypes(themesDir: string, dts: string): Promise<string> {
  return writeBrandFile(themesDir, "tokens.d.ts", dts);
}
