/**
 * The groups a theme document declares, in document order, then any
 * contract-known groups no document states.
 */

import { asRecord } from "../json.ts";
import rolesDoc from "../base/roles.json" with { type: "json" };
import referenceDoc from "../base/reference.json" with { type: "json" };
import { ELEMENT_ROLES } from "./elements.ts";
import { BASE_ROLES } from "./roles.ts";
import type { ThemeDocument } from "../pipeline/types.ts";

/** What a token family governs in two-zone UI authoring. */
export type TokenZone = "layout" | "skin" | "structure";

const TOKEN_ZONES: Record<string, true> = { layout: true, skin: true, structure: true };

function readGroupZones(node: unknown, prefix: string[], out: Record<string, TokenZone>): void {
  const record = asRecord(node);
  if (record === undefined || Object.hasOwn(record, "$value")) return;
  const spin = asRecord(asRecord(record["$extensions"])?.["spin"]);
  const zone = spin?.["zone"];
  if (prefix.length > 0 && typeof zone === "string" && Object.hasOwn(TOKEN_ZONES, zone)) {
    out[prefix.join(".")] = zone as TokenZone;
  }
  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith("$") || key === "modes") continue;
    readGroupZones(child, [...prefix, key], out);
  }
}

const DECLARED_GROUP_ZONES: Readonly<Record<string, TokenZone>> = (() => {
  const zones: Record<string, TokenZone> = {};
  readGroupZones(rolesDoc, [], zones);
  readGroupZones(referenceDoc, [], zones);
  return zones;
})();

/** Zone ownership by dotted token group, derived from base DTCG metadata. */
export function themeGroupZones(): Readonly<Record<string, TokenZone>> {
  return DECLARED_GROUP_ZONES;
}
/** Document keys that are metadata rather than token groups. */
const METADATA: Record<string, true> = {
  modes: true,
  $extends: true,
  $extensions: true,
  $description: true,
  $schema: true,
};

/** Append `group` unless already present. */
function pushGroup(groups: string[], seen: Set<string>, group: string): void {
  if (seen.has(group)) return;
  seen.add(group);
  groups.push(group);
}

/** Contract groups in declaration order: base roles, then per-element. */
export function contractGroups(): readonly string[] {
  const groups: string[] = [];
  const seen = new Set<string>();
  for (const role of BASE_ROLES) {
    pushGroup(groups, seen, role.path.split(".")[0] as string);
  }
  for (const role of ELEMENT_ROLES) pushGroup(groups, seen, role.group);
  return groups;
}

/**
 * Groups one document declares, in document order. A top-level `dark`
 * key is a mode restatement, not a group. Malformed (non-object) documents
 * declare no groups.
 */
export function documentGroups(
  document: ThemeDocument,
): readonly string[] {
  const record = asRecord(document);
  if (record === undefined) return [];
  const groups: string[] = [];
  for (const key of Object.keys(record)) {
    if (Object.hasOwn(METADATA, key) || key.startsWith("$")) continue;
    if (key.toLowerCase() === "dark") continue;
    groups.push(key);
  }
  return groups;
}

/** Document groups first, then contract groups no document states. */
export function themeGroups(
  documents: readonly ThemeDocument[],
): readonly string[] {
  const groups: string[] = [];
  const seen = new Set<string>();
  for (const document of documents ?? []) {
    for (const group of documentGroups(document)) pushGroup(groups, seen, group);
  }
  for (const group of contractGroups()) pushGroup(groups, seen, group);
  return groups;
}
