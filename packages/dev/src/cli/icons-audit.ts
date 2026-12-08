/**
 * Brand icon audit: usage, dead aliases, and style coverage per brand.
 *
 * Reads brand maps over the starter, scans governed sources for
 * `icon("…")` calls, and reports what is used, what is dead, and what
 * styles each mapping ships. Read-only: curation happens through the
 * LSP quick-fix and the gallery, never here.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadBrandMap, type BrandIconMap } from "@spinjs/server/project";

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

const STARTER_URL = new URL("../../icons/minimal.json", import.meta.url);

function starterMap(): BrandIconMap {
  try {
    const doc = JSON.parse(readFileSync(STARTER_URL, "utf8")) as {
      library?: unknown;
      style?: unknown;
      icons?: unknown;
    };
    return {
      library: typeof doc.library === "string" ? doc.library : "tabler",
      style: typeof doc.style === "string" ? doc.style : "outline",
      icons:
        typeof doc.icons === "object" && doc.icons !== null && !Array.isArray(doc.icons)
          ? (doc.icons as Record<string, string>)
          : {},
    };
  } catch {
    return { library: "tabler", style: "outline", icons: {} };
  }
}

function sourceFiles(root: string): string[] {
  const out: string[] = [];
  const stack = [join(root, "src"), join(root, "app"), join(root, "lib")];
  while (stack.length > 0) {
    const dir = stack.pop() as string;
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
  const starter = starterMap();
  let brands: string[] = [];
  try {
    brands = readdirSync(join(root, "spin"), { withFileTypes: true })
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
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    try {
      if (statSync(file).size > 262144) continue;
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
  const styles: Record<string, readonly string[]> = {};
  try {
    const dir = new URL("../../icons/", import.meta.url);
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(".json") || file === "minimal.json") continue;
      try {
        const doc = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as {
          set?: unknown;
          styles?: unknown;
        };
        if (typeof doc.set === "string" && Array.isArray(doc.styles)) {
          styles[doc.set] = (doc.styles as unknown[]).filter(
            (style): style is string => typeof style === "string",
          );
        }
      } catch {
        // An unreadable mapping is the validator's business, not the audit's.
      }
    }
  } catch {
    // No mappings dir: the audit still reports usage.
  }
  const out: BrandIconAudit[] = [];
  for (const brand of brands) {
    let map: BrandIconMap;
    try {
      map = await loadBrandMap(root, brand, starter);
    } catch {
      continue;
    }
    const served = Object.keys(map.icons).sort();
    const spent = served.filter((name) => used.has(name));
    const dead = served.filter((name) => !used.has(name));
    const unmapped = [...used.keys()].filter(
      (name) => !served.includes(name) && !Object.keys(starter.icons).includes(name),
    );
    out.push({ name: brand, library: map.library, style: map.style, served, used: spent, dead, unmapped });
  }
  return { brands: out, styles };
}
