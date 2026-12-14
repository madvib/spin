/** Two-zone authoring model: host templates vs. components. */

import { isAbsolute, relative, resolve } from "node:path";
import { COMPONENTS_DIR, PRIMITIVES_DIR, PROJECT_DIR } from "@spinjs/server/project/facts";
import { cachedIntegration } from "@spinjs/server/project/integration";
import type { ClassFacts, Facts, Finding, Strictness } from "./core.ts";
import { judgedRoot, rootOf } from "./provider.ts";
import { coreName } from "./semantic.ts";
import type { Tier } from "./tiers.ts";

export type FileZone = "component" | "host";
export type UtilitiesMode = "layout" | "all";
export type UtilitiesPolicy = "*" | readonly string[];

const DEFAULT_UTILITIES_POLICY: readonly string[] = ["layout", "spacing"];

/** Default component/primitives dirs, derived from the project-dir convention. */
const DEFAULT_COMPONENTS_DIR = COMPONENTS_DIR;
const DEFAULT_PRIMITIVES_DIR = `${PROJECT_DIR}/${PRIMITIVES_DIR}`;

function hasRoot(root: string | undefined): root is string {
  return root !== undefined && root !== "";
}

export type ZoneKind =
  | "variant"
  | "icon"
  | "type-voice"
  | Tier
  | "unknown";
export interface ZoneVocabulary {
  readonly variants: ReadonlySet<string>;
  readonly tiers: ReadonlyMap<string, Tier>;
  readonly coreOf: (cls: string) => string;
}

/** Whether a project file belongs to component styling (`componentsDir` / `primitivesDir`) or host markup. */
export function resolveFileZone(
  root: string | undefined,
  filename: string | undefined,
): FileZone {
  if (!hasRoot(root) || filename === undefined || filename === "" || filename.startsWith("<")) {
    return "host";
  }
  const absFile = resolve(filename);
  const loaded = cachedIntegration(root)?.integration;
  const rawDirs = [
    ...(loaded?.componentsDirs ?? []),
    loaded?.componentsDir ?? DEFAULT_COMPONENTS_DIR,
    ...(loaded?.primitivesDirs ?? []),
    loaded?.primitivesDir ?? DEFAULT_PRIMITIVES_DIR,
  ];
  for (const dir of rawDirs) {
    const absDir = isAbsolute(dir) ? resolve(dir) : resolve(root, dir);
    const rel = relative(absDir, absFile).replace(/\\/g, "/");
    if (rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))) return "component";
  }
  return "host";
}

/** The project's allowed utility tiers (`"*"` for all, or an array of tier names). */
export function projectUtilitiesPolicy(root: string | undefined): UtilitiesPolicy {
  if (!hasRoot(root)) return "*";
  const utilities: unknown = cachedIntegration(root)?.integration.utilities;
  if (utilities === undefined) return "*";
  if (utilities === "*" || utilities === "all") return "*";
  if (utilities === "layout") return DEFAULT_UTILITIES_POLICY;
  if (Array.isArray(utilities)) {
    const tiers: string[] = [];
    for (const value of utilities) {
      if (typeof value !== "string") return DEFAULT_UTILITIES_POLICY;
      tiers.push(value);
    }
    return tiers;
  }
  return DEFAULT_UTILITIES_POLICY;
}

/** The project's configured host-template utility mode (`"layout"` or `"all"`). */
export function projectUtilitiesMode(root: string | undefined): UtilitiesMode {
  return projectUtilitiesPolicy(root) === "*" ? "all" : "layout";
}

/** The project's configured semantic strictness, or undefined when unset. */
export function projectStrictness(root: string | undefined): Strictness | undefined {
  if (!hasRoot(root)) return undefined;
  return cachedIntegration(root)?.integration.strictness;
}
/** Build a `ZoneVocabulary` from already-computed project `Facts`. */
export function zoneVocabularyFromFacts(facts: Facts): ZoneVocabulary {
  return {
    variants: facts.variants,
    tiers: facts.tiers,
    coreOf: (cls) => coreName(cls, facts.prefixes),
  };
}


/** Classify a token for zone gating; `"unknown"` is left for closed-vocabulary checks. */
export function zoneKindOf(cls: string, vocab: ZoneVocabulary): ZoneKind {
  if (vocab.variants.has(cls)) return "variant";
  const core = vocab.coreOf(cls);
  if (vocab.variants.has(core)) return "variant";
  if (core.startsWith("i-")) return "icon";
  if (core.startsWith("type-")) return "type-voice";
  return vocab.tiers.get(cls) ?? vocab.tiers.get(core) ?? "unknown";
}

const LAYOUT_DENIES: ReadonlySet<ZoneKind> = new Set<ZoneKind>([
  "skin",
  "structure",
  "type-voice",
]);

/** Whether a utility mode or tier policy rejects a token kind in application templates. */
export function zoneDenies(mode: UtilitiesMode | UtilitiesPolicy, kind: ZoneKind): boolean {
  if (mode === "all" || mode === "*") return false;
  if (mode === "layout") return LAYOUT_DENIES.has(kind);
  if (kind === "variant" || kind === "icon" || kind === "unknown") {
    return false;
  }
  if (kind === "type-voice") {
    return !mode.includes("structure") && !mode.includes("type-voice");
  }
  return !mode.includes(kind);
}

/** Check whether application templates wear utilities outside their allowed tiers. */
export function checkUtilitiesZone(
  facts: Facts,
  node: ClassFacts,
  filename: string,
): Finding[] {
  if (!facts.readable) return [];
  const root = rootOf(filename) ?? judgedRoot(filename);
  const policy = projectUtilitiesPolicy(root);
  if (policy === "*") return [];
  if (resolveFileZone(root, filename) !== "host") return [];
  const vocab = zoneVocabularyFromFacts(facts);
  const out: Finding[] = [];
  for (const cls of node.classes) {
    if (!zoneDenies(policy, zoneKindOf(cls, vocab))) continue;
    out.push({
      messageId: "zone",
      data: { cls },
      position: node.position,
      remedy:
        "Application templates only allow configured utility tiers, primitives, and `.spin` components; move visual styling into a `.spin` component or `spin/primitives/`.",
    });
  }
  return out;
}
