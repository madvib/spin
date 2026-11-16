/**
 * Two-zone authoring model: host templates vs. components.
 *
 * One source of truth for file zoning (`resolveFileZone`), project mode
 * (`projectUtilitiesMode`), token classification (`zoneKindOf`, `zoneDenies`),
 * and tag-scoped `:host(.variant)` ownership (`hostVariantStatus`). Consumed
 * identically by lints, LSP, and `strictClasses`.
 */

import { relative } from "node:path";
import { configIn } from "@spinjs/server/project";
import type { ClassFacts, Facts, Finding } from "./core.ts";
import { judgedRoot, rootOf } from "./provider.ts";
import { coreName } from "./semantic.ts";
import type { Tier } from "./tiers.ts";

export type FileZone = "component" | "host";
export type UtilitiesMode = "layout" | "all";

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
  readonly hostVariantsByTag?: ReadonlyMap<string, ReadonlySet<string>>;
}

/** Whether a project file belongs to component styling (`componentsDir` / `primitivesDir`) or host markup. */
export function resolveFileZone(
  root: string | undefined,
  filename: string | undefined,
): FileZone {
  if (root === undefined || filename === undefined || filename === "" || filename.startsWith("<")) {
    return "host";
  }
  const rel = relative(root, filename).replace(/\\/g, "/");
  if (rel.startsWith("..")) return "host";
  const config = configIn(root);
  const dirs = [config.componentsDir ?? "spin/components", config.primitivesDir ?? "spin/primitives"];
  for (const dir of dirs) {
    const clean = dir.replace(/\\/g, "/").replace(/\/$/, "").replace(/^\.\//, "");
    if (rel === clean || rel.startsWith(`${clean}/`)) return "component";
  }
  return "host";
}

/** The project's configured host-template utility mode (`"layout"` or `"all"`). */
export function projectUtilitiesMode(root: string | undefined): UtilitiesMode {
  if (root === undefined || root === "") return "all";
  return configIn(root).utilities ?? "all";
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

/** Whether `:host(.cls)` variants belong to `tag`, another component's tag, or no component. */
export function hostVariantStatus(
  cls: string,
  tag: string | undefined,
  hostVariantsByTag?: ReadonlyMap<string, ReadonlySet<string>>,
): "none" | "match" | "mismatch" {
  if (hostVariantsByTag === undefined || hostVariantsByTag.size === 0) return "none";
  if (tag !== undefined && hostVariantsByTag.get(tag)?.has(cls) === true) return "match";
  for (const variants of hostVariantsByTag.values()) {
    if (variants.has(cls)) return "mismatch";
  }
  return "none";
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

/** Whether a utility mode rejects a token kind in host templates. */
export function zoneDenies(mode: UtilitiesMode, kind: ZoneKind): boolean {
  return mode === "layout" && LAYOUT_DENIES.has(kind);
}

/** Check whether host templates under `utilities: "layout"` wear paint/type utilities. */
export function checkUtilitiesZone(
  facts: Facts,
  node: ClassFacts,
  filename: string,
): Finding[] {
  if (!facts.readable || facts.shortcuts === null) return [];
  const root = rootOf(filename) ?? judgedRoot(filename);
  if (projectUtilitiesMode(root) !== "layout") return [];
  if (resolveFileZone(root, filename) !== "host") return [];
  const vocab = zoneVocabularyFromFacts(facts);
  const out: Finding[] = [];
  for (const cls of node.classes) {
    if (!zoneDenies("layout", zoneKindOf(cls, vocab))) continue;
    out.push({
      messageId: "zone",
      data: { cls },
      position: node.position,
      remedy:
        "Host templates allow layout utilities, primitives, and `.spin` components; move visual styling into a `.spin` component or `spin/primitives/`.",
    });
  }
  return out;
}
