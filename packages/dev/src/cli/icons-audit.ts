/** Brand icon audit: usage, dead aliases, and style coverage per brand. Read-only. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadBrandMap, PROJECT_DIR, type BrandIconMap } from "@spinjs/server/project";
import { MINIMAL_ICONS as starterDoc, TABLER_ICONS } from "../plugin/icon-maps.ts";
import { parseLibraryMapping } from "../plugin/brand-icons.ts";

/** One brand's audit: names served, spent, and silent. */
export interface BrandIconAudit {
  readonly name: string;
  readonly library: string;
  readonly style: string;
  readonly served: readonly string[];
  readonly used: readonly string[];
  readonly dead: readonly string[];
  readonly unmapped: readonly string[];
}

/** The audit: per brand, plus the mapping styles in play. */
export interface IconsAuditReport {
  readonly brands: readonly BrandIconAudit[];
  readonly styles: Readonly<Record<string, readonly string[]>>;
}

/** Files over this size are not scanned for icon uses. */
const MAX_SOURCE_BYTES = 256 * 1024;

function sourceFiles(root: string): string[] {
  const out: string[] = [];
  const stack = [join(root, "src"), join(root, "app"), join(root, "lib")];
  while (stack.length > 0) {
    const dir = stack.pop();
    if (dir === undefined) break;
    let entries: { name: string; isDirectory(): boolean }[];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        stack.push(full);
      } else if (/\.(?:ts|tsx|js|jsx|spin|vue|svelte)$/.test(entry.name)) {
        out.push(full);
      }
    }
  }
  return out;
}

/** Audit a project's brand icons: usage against maps, styles per mapping. */
export async function auditBrandIcons(root: string): Promise<IconsAuditReport> {
  const starter: BrandIconMap = starterDoc;
  let brands: string[] = [];
  try {
    brands = readdirSync(join(root, PROJECT_DIR), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return { brands: [], styles: {} };
  }
  const used = new Map<string, Set<string>>();
  for (const file of sourceFiles(root)) {
    let text: string;
    try {
      if (statSync(file).size > MAX_SOURCE_BYTES) continue;
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const match of text.matchAll(/\bicon\(\s*["']([^"']+)["']/g)) {
      const name = match[1];
      if (name === undefined) continue;
      if (!used.has(name)) used.set(name, new Set());
      used.get(name)?.add(file);
    }
  }
  const starterNames = new Set(Object.keys(starter.icons));
  const styles: Record<string, readonly string[]> = {};
  const tabler = parseLibraryMapping(TABLER_ICONS);
  if (tabler.set !== "") styles[tabler.set] = tabler.styles;
  const out: BrandIconAudit[] = [];
  for (const brand of brands) {
    let map: BrandIconMap;
    try {
      map = await loadBrandMap(join(root, PROJECT_DIR), brand, starter);
    } catch {
      continue;
    }
    const served = Object.keys(map.icons).sort();
    const servedSet = new Set(served);
    const spent = served.filter((name) => used.has(name));
    const dead = served.filter((name) => !used.has(name));
    const unmapped = [...used.keys()].filter(
      (name) => !servedSet.has(name) && !starterNames.has(name),
    );
    out.push({ name: brand, library: map.library, style: map.style, served, used: spent, dead, unmapped });
  }
  return { brands: out, styles };
}
