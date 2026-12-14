import { readdir } from "node:fs/promises";
import { join } from "node:path";

const SKIP_DIRECTORIES = new Set(["node_modules", "dist", "out", "coverage", "public"]);

export function isProjectSource(path: string): boolean {
  return /\.(?:html?|[cm]?[jt]s|[jt]sx|vue|svelte|astro|spin)$/.test(path);
}

export async function projectSourceFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  const pending = [root];
  while (pending.length > 0) {
    const dir = pending.pop();
    if (dir === undefined) break;
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith(".") && !SKIP_DIRECTORIES.has(entry.name)) pending.push(path);
      } else if (isProjectSource(entry.name)) {
        files.push(path);
      }
    }
  }
  return files.sort();
}
