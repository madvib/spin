/** The components over RPC — never by importing the library. */

import { icon } from "studio-ui/icons";
import { EXAMPLE_ONLOAD } from "@spinjs/dev/examples";
import { UNIFIED_COMPONENT_GROUPS } from "@spinjs/runtime";
import { hostPath, spinClient } from "./client.ts";

const COMPONENT_PREFIX = "component-";

/** One example row, as the RPC surface carries it. */
export interface RpcExample {
  readonly name: string;
  readonly html: string;
  /** The authored typed-call markup the html was built from, when shipped. */
  readonly source?: string;
  /** The mount tag (`slider-basic`), rendered in the preview stage. */
  readonly mountHtml?: string;
  /** The example stem (`basic`), for the copy-to-project call. */
  readonly stem?: string;
  readonly copyable?: boolean;
  /** Runs against the row after it mounts, for property-driven examples. */
  readonly onLoad?: string;
}

/** One component, with its examples, in one payload. */
export interface RpcComponent {
  readonly name: string;
  readonly kind: "css" | "spin";
  readonly source?: "library" | "project";
  readonly origin?: "shipped" | "copied" | "custom";
  readonly file?: string;
  readonly dir?: string;
  /** The winning file's path when a later resolved dir defines the same name. */
  readonly shadowedBy?: string;
  /** True in the static sandbox: no project build stands behind the row. */
  readonly disconnected?: boolean;
  readonly active?: boolean;
  readonly manifest?: {
    readonly parts: readonly string[];
    readonly slots: readonly string[];
    readonly readers: readonly string[];
    readonly methods: readonly string[];
    readonly commands: readonly string[];
    readonly events: readonly string[];
  };
  readonly tags: readonly string[];
  readonly variants: readonly string[];
  readonly reads: readonly string[];
  readonly examples?: {
    readonly note: string;
    readonly onLoad?: string;
    readonly classes?: readonly {
      readonly name: string;
      readonly kind: string;
      readonly description: string;
    }[];
    readonly rows: readonly RpcExample[];
  };
}

type ListedEntry = Omit<RpcComponent, "name" | "kind"> & {
  readonly kind: "css" | "spin";
  readonly name: string;
};

/**
 * Every component, in one call: CSS primitives plus `.spin` components.
 * Library scope (default) is everything shipped; project scope is only
 * what the served project adopted or authored.
 */
export async function listPrimitives(
  scope: "library" | "project" = "library",
): Promise<readonly RpcComponent[]> {
  const client = await spinClient();
  const listed = (await client.components.list({ scope })) as readonly ListedEntry[];
  return listed.filter((entry) =>
    scope === "project" ? entry.active !== false : entry.source !== "project"
  ).map((entry) => {
    if (entry.kind === "spin") {
      const examples = entry.examples === undefined
        ? undefined
        : {
          ...entry.examples,
          rows: entry.examples.rows.map((row) => {
            const onLoad = entry.source === "library" && row.stem !== undefined
              ? (EXAMPLE_ONLOAD[`${entry.name}/${row.stem}`] ?? row.onLoad)
              : row.onLoad;
            return onLoad === undefined ? row : { ...row, onLoad };
          }),
        };
      return {
        name: `${COMPONENT_PREFIX}${entry.name}`,
        kind: "spin" as const,
        source: entry.source ?? "library",
        ...(entry.file === undefined ? {} : { file: entry.file }),
        ...(entry.dir === undefined ? {} : { dir: entry.dir }),
        ...(entry.disconnected === undefined ? {} : { disconnected: entry.disconnected }),
        ...(entry.manifest === undefined ? {} : { manifest: entry.manifest }),
        tags: [...entry.tags],
        variants: [...entry.variants],
        reads: [...entry.reads],
        examples,
      };
    }
    return {
      name: entry.name,
      kind: "css" as const,
      ...(entry.source === undefined ? {} : { source: entry.source }),
      ...(entry.origin === undefined ? {} : { origin: entry.origin }),
      ...(entry.file === undefined ? {} : { file: entry.file }),
      ...(entry.dir === undefined ? {} : { dir: entry.dir }),
      ...(entry.shadowedBy === undefined ? {} : { shadowedBy: entry.shadowedBy }),
      ...(entry.disconnected === undefined ? {} : { disconnected: entry.disconnected }),
      ...(entry.active === undefined ? {} : { active: entry.active }),
      tags: [...entry.tags],
      variants: [...entry.variants],
      reads: [...entry.reads],
      examples: entry.examples,
    };
  });
}

/** Copy one machine example into the project. */
export async function copyComponentExample(
  name: string,
  example?: string,
): Promise<{ file: string | null; tag: string | null; error: string | null }> {
  const bare = name.startsWith(COMPONENT_PREFIX)
    ? name.slice(COMPONENT_PREFIX.length)
    : name;
  return (await spinClient()).components.copy({
    name: bare,
    ...(example === undefined ? {} : { example }),
  });
}

export async function copyPrimitiveCss(
  name: string,
): Promise<{ file: string | null; stylesFile: string | null; error: string | null }> {
  return (await spinClient()).components.copyPrimitive({ name });
}

/** One component token a component declares: its path, type, scaffold value. */
export interface RpcComponentToken {
  readonly path: string;
  readonly type: string;
  readonly value: string;
}

/** One component's contract: vocabulary, reads, and its component tokens. */
export interface RpcContract {
  readonly tags: readonly string[];
  readonly variants: readonly string[];
  readonly reads: readonly string[];
  readonly component: readonly RpcComponentToken[];
}

/**
 * A component's contract in one call, including the component tokens
 * `components.list` does not carry. Undefined for an unknown component.
 */
export async function primitivesContract(
  name: string,
  options?: { readonly scope?: "library" | "project"; readonly file?: string },
): Promise<RpcContract | undefined> {
  const result = await (await spinClient()).components.contract({
    name,
    ...(options?.scope === undefined ? {} : { scope: options.scope }),
    ...(options?.file === undefined ? {} : { file: options.file }),
  });
  if ("error" in result) return undefined;
  return {
    tags: [...result.tags],
    variants: [...result.variants],
    reads: [...result.reads],
    component: [...result.component],
  };
}

/** What a specimen compile over the project's definitions answered. */
export interface RpcSpecimen {
  readonly css: string;
  readonly mode: "project" | "disconnected";
  readonly files: readonly string[];
  readonly error: string | null;
}

/**
 * Compile one specimen's CSS from the served project's definitions.
 * Any failure is `undefined`: the specimen renders through the studio's sheet.
 */
export async function specimenCss(
  name: string | undefined,
  html: string,
  source: string | undefined,
): Promise<RpcSpecimen | undefined> {
  try {
    return await (await spinClient()).components.specimen({
      ...(name === undefined ? {} : { name }),
      html,
      ...(source === undefined ? {} : { source }),
    });
  } catch {
    return undefined;
  }
}

export async function primitivesTokens(name: string) {
  return (await spinClient()).components.tokens({ name });
}

export { EXAMPLE_ONLOAD };

export function componentScope(search: string): "project" | "library" {
  return new URLSearchParams(search).get("scope") === "library" ? "library" : "project";
}

export function componentHref(name: string | undefined, scope: "library" | "project"): string {
  const path = name === undefined ? "/components" : `/components/${encodeURIComponent(name)}`;
  return hostPath(scope === "library" ? `${path}?scope=library` : path);
}

export function displayComponentName(name: string): string {
  const bare = name.startsWith(COMPONENT_PREFIX) ? name.slice(COMPONENT_PREFIX.length) : name;
  return bare.replace(/-/g, " ");
}

/** One unified rail group: a purpose, and the rows filed under it. */
export interface UnifiedGroup {
  readonly label: string;
  readonly rows: readonly { readonly name: string; readonly icon: string }[];
}

/**
 * The unified rail: every component filed by purpose, primitives and
 * machines side by side. Unnamed components land in "Other"; rows sort
 * by display name.
 */
export function unifiedComponentGroups(
  items: readonly RpcComponent[],
  filter: "all" | "css" | "spin",
  query: string,
  icons: Readonly<Record<string, string>>,
): readonly UnifiedGroup[] {
  const needle = query.trim().toLowerCase();
  const kept = new Map<string, RpcComponent>();
  for (const item of items) {
    if (filter !== "all" && item.kind !== filter) continue;
    if (
      needle !== "" &&
      !displayComponentName(item.name).includes(needle) &&
      !item.name.replace(/-/g, " ").includes(needle)
    ) continue;
    kept.set(item.name, item);
  }
  const rowOf = (name: string) => ({
    name,
    icon: icons[name] ?? icon("box"),
  });
  const byName = (a: { name: string }, b: { name: string }): number =>
    displayComponentName(a.name).localeCompare(displayComponentName(b.name));
  const groups: UnifiedGroup[] = [];
  const projects = [...kept.keys()]
    .filter((name) => kept.get(name)?.source === "project")
    .map(rowOf)
    .sort(byName);
  if (projects.length > 0) groups.push({ label: "Project Components", rows: projects });
  for (const group of UNIFIED_COMPONENT_GROUPS) {
    const rows = group.members
      .filter((name) => kept.has(name) && kept.get(name)?.source !== "project")
      .map(rowOf)
      .sort(byName);
    if (rows.length > 0) groups.push({ label: group.label, rows });
  }
  const filed = new Set(UNIFIED_COMPONENT_GROUPS.flatMap((group) => group.members));
  const rest = [...kept.keys()]
    .filter((name) => !filed.has(name) && kept.get(name)?.source !== "project")
    .map(rowOf)
    .sort(byName);
  if (rest.length > 0) groups.push({ label: "Other", rows: rest });
  return groups;
}
