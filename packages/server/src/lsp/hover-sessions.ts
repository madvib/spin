import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { NullHoverProvider, type HoverProvider, type HoverRange } from "./hover-types.ts";
import { TsgoHoverProvider } from "./tsgo-hover-provider.ts";

const sessions = new Map<string, HoverProvider>();
const pending = new Map<string, Promise<HoverProvider>>();

function typescriptPkgDirFrom(start: string): string | null {
  let dir = start;
  for (;;) {
    const candidate = join(dir, "node_modules/typescript/package.json");
    if (existsSync(candidate)) return join(dir, "node_modules/typescript");
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** The project's own TS7 native binary, else this package's typescript dep. */
async function resolveTsgoExe(root: string): Promise<string | null> {
  const dirs: string[] = [];
  const fromProject = typescriptPkgDirFrom(root);
  if (fromProject !== null) dirs.push(fromProject);
  try {
    dirs.push(dirname(createRequire(import.meta.url).resolve("typescript/package.json")));
  } catch {
    // No bundled typescript to fall back to.
  }
  for (const pkgDir of dirs) {
    const candidate = join(pkgDir, "lib/getExePath.js");
    if (!existsSync(candidate)) continue;
    try {
      const getExePath = (await import(pathToFileURL(candidate).href)).default as () => string;
      const exe = getExePath();
      if (existsSync(exe)) return exe;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

/** The hover provider for one project root, created once per root. */
export function hoverProviderFor(root: string): Promise<HoverProvider> {
  const existing = sessions.get(root);
  if (existing !== undefined) return Promise.resolve(existing);
  const inFlight = pending.get(root);
  if (inFlight !== undefined) return inFlight;
  const created = (async (): Promise<HoverProvider> => {
    const exe = await resolveTsgoExe(root);
    const provider: HoverProvider =
      exe === null ? new NullHoverProvider() : new TsgoHoverProvider(root, exe);
    sessions.set(root, provider);
    pending.delete(root);
    return provider;
  })();
  pending.set(root, created);
  return created;
}

/** Hover ranges for one file's text under one project root. Never throws. */
export async function hoverRangesFor(
  root: string,
  file: string,
  text: string,
): Promise<readonly HoverRange[]> {
  try {
    const provider = await hoverProviderFor(root);
    return await provider.rangesFor(file, text);
  } catch {
    return [];
  }
}

/** Stop every project session (daemon shutdown, tests). */
export function disposeHoverSessions(): void {
  for (const provider of sessions.values()) provider.dispose();
  sessions.clear();
  pending.clear();
}
