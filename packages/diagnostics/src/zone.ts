/**
 * Two-zone authoring model: host templates vs. components.
 *
 * One source of truth for file zoning (`resolveFileZone`), project mode
 * (`projectUtilitiesMode`), and token classification (`zoneKindOf`, `zoneDenies`).
 * Consumed identically by lints, LSP, and `strictClasses`.
 */

import { isAbsolute, relative, resolve } from "node:path";
import { expandVariantGroups } from "@spinjs/components/runtime";
import { cachedIntegration } from "@spinjs/server/project";
import type { ClassFacts, Facts, Finding, Strictness } from "./core.ts";
import { judgedRoot, rootOf } from "./provider.ts";
import { coreName } from "./semantic.ts";
import type { Tier } from "./tiers.ts";

export type FileZone = "component" | "host";
export type UtilitiesMode = "layout" | "all";
export type UtilitiesPolicy = "*" | readonly string[];

const DEFAULT_UTILITIES_POLICY: readonly string[] = ["layout", "spacing"];

export type ZoneKind =
  | "variant"
  | "shortcut"
  | "icon"
  | "type-voice"
  | Tier
  | "unknown";
export interface ZoneVocabulary {
  readonly variants: ReadonlySet<string>;
  readonly hasShortcut: (name: string) => boolean;
  readonly tiers: ReadonlyMap<string, Tier>;
  readonly coreOf: (cls: string) => string;
}

/** Whether a project file belongs to component styling (`componentsDir` / `primitivesDir`) or host markup. */
export function resolveFileZone(
  root: string | undefined,
  filename: string | undefined,
): FileZone {
  if (root === undefined || filename === undefined || filename === "" || filename.startsWith("<")) {
    return "host";
  }
  const absFile = resolve(filename);
  const loaded = cachedIntegration(root)?.integration;
  const rawDirs = [
    ...(loaded?.componentsDirs ?? []),
    loaded?.componentsDir ?? "spin/components",
    ...(loaded?.primitivesDirs ?? []),
    loaded?.primitivesDir ?? "spin/primitives",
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
  if (root === undefined || root === "") return "*";
  const utilities: unknown = cachedIntegration(root)?.integration.utilities;
  if (utilities === undefined) return "*";
  if (utilities === "*" || utilities === "all") return "*";
  if (utilities === "layout") return DEFAULT_UTILITIES_POLICY;
  if (Array.isArray(utilities)) {
    const tiers: string[] = [];
    for (const value of utilities as readonly unknown[]) {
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
  if (root === undefined || root === "") return undefined;
  return cachedIntegration(root)?.integration.strictness;
}
/** Build a `ZoneVocabulary` from already-computed project `Facts`. */
export function zoneVocabularyFromFacts(facts: Facts): ZoneVocabulary {
  return {
    variants: facts.variants,
    hasShortcut: (name) => facts.shortcuts?.has(name) ?? false,
    tiers: facts.tiers,
    coreOf: (cls) => coreName(cls, facts.prefixes),
  };
}


/** Classify a token for zone gating; `"unknown"` is left for closed-vocabulary checks. */
export function zoneKindOf(cls: string, vocab: ZoneVocabulary): ZoneKind {
  if (vocab.variants.has(cls)) return "variant";
  if (vocab.hasShortcut(cls)) return "shortcut";
  const core = vocab.coreOf(cls);
  if (vocab.variants.has(core)) return "variant";
  if (vocab.hasShortcut(core)) return "shortcut";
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
  if (kind === "variant" || kind === "shortcut" || kind === "icon" || kind === "unknown") {
    return false;
  }
  if (kind === "type-voice") {
    return !mode.includes("structure") && !mode.includes("type-voice");
  }
  return !mode.includes(kind);
}

/** Denied utility tokens an app-level shortcut spends under the tier policy. */
export function checkAppShortcutTiers(
  appShortcuts: Record<string, string> | undefined,
  policy: UtilitiesPolicy,
  vocab: ZoneVocabulary,
): Array<{ shortcut: string; cls: string }> {
  if (policy === "*" || appShortcuts === undefined) return [];
  const out: Array<{ shortcut: string; cls: string }> = [];
  for (const [shortcut, expansion] of Object.entries(appShortcuts)) {
    for (const cls of expandVariantGroups(expansion).split(/\s+/).filter(Boolean)) {
      if (zoneDenies(policy, zoneKindOf(cls, vocab))) out.push({ shortcut, cls });
    }
  }
  return out;
}

/** Check whether application templates wear utilities outside their allowed tiers. */
export function checkUtilitiesZone(
  facts: Facts,
  node: ClassFacts,
  filename: string,
): Finding[] {
  if (!facts.readable || facts.shortcuts === null) return [];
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
