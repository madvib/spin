/** Consumer roots refuse authoring writes; the owning project performs them. */

async function packageNameNear(dir: string): Promise<string | undefined> {
  const { readFile } = await import("node:fs/promises");
  const { dirname, resolve } = await import("node:path");
  let current = resolve(dir);
  for (let depth = 0; depth < 3; depth++) {
    try {
      const parsed = JSON.parse(await readFile(`${current}/package.json`, "utf8")) as unknown;
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "name" in parsed &&
        typeof parsed.name === "string" &&
        parsed.name.length > 0
      ) {
        return parsed.name;
      }
    } catch {
      // Try the enclosing package.
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

export async function authoringWriteError(root: string): Promise<string | null> {
  const { isAbsolute, relative, resolve } = await import("node:path");
  const absRoot = resolve(root);
  const { loadSpinIntegration, cachedIntegration } = await import("./integration.ts");
  await loadSpinIntegration(absRoot);
  const loaded = cachedIntegration(absRoot);
  if (loaded === undefined || loaded.source === "embedded") return null;
  const dsRoot = loaded.integration.dsRoot;
  if (dsRoot === undefined || dsRoot === "") return null;
  const absDs = isAbsolute(dsRoot) ? dsRoot : resolve(absRoot, dsRoot);
  const rel = relative(absRoot, absDs).replace(/\\/g, "/");
  const outside =
    rel === ".." ||
    rel.startsWith("../") ||
    isAbsolute(rel) ||
    `/${rel}/`.includes("/node_modules/");
  if (!outside) return null;
  const name = (await packageNameNear(absDs)) ?? absDs;
  return `[spin] this root consumes the design system from ${name} at ${absDs}; edit that owner instead.`;
}
