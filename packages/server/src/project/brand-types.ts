/**
 * The project's generated brand files (`spin/tokens.d.ts` and friends).
 * The bundler owns the content; the server owns the write. Files are
 * written atomically (temp file + rename) so readers never see a
 * partial file.
 */
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Write a generated file into the themes directory (`spin/` or the DS's equivalent), atomically. */
export async function writeBrandFile(
  themesDir: string,
  file: string,
  content: string,
): Promise<string> {
  await mkdir(themesDir, { recursive: true });
  const path = join(themesDir, file);
  const tmp = join(themesDir, `.${file}.tmp-${process.pid}`);
  try {
    await writeFile(tmp, content, "utf8");
    await rename(tmp, path);
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => undefined);
    throw err;
  }
  return path;
}

/** Write the brand types module into the themes directory. */
export async function writeBrandTypes(themesDir: string, dts: string): Promise<string> {
  return writeBrandFile(themesDir, "tokens.d.ts", dts);
}
