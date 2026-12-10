import { coerceJsonArray, defaultTwin, isRecord } from "@spinjs/components/runtime";

export interface TreeExpandedChange {
  readonly expandedValue: readonly string[];
}
export interface TreeSelectionChange {
  readonly selectedValue: readonly string[];
}
export interface TreeFocusChange {
  readonly focusedValue: string | null;
}
export interface TreeCheckedChange {
  readonly checkedValue: readonly string[];
}
export interface TreeLoadComplete {
  readonly value: string;
}

export interface TreeArgs {
  readonly nodes?: readonly TreeNodeShape[] | string;
  readonly expandedValue?: readonly string[];
  readonly selectedValue?: readonly string[];
  readonly checkedValue?: readonly string[];
  readonly selectionMode?: string;
  readonly expandOnClick?: boolean;
  readonly rename?: boolean;
  readonly typeahead?: boolean;
  readonly loadChildren?: unknown;
}

export interface TreeNodeShape {
  readonly value: string;
  readonly label: string;
  readonly children?: readonly TreeNodeShape[] | undefined;
  readonly [key: string]: unknown;
}

/** Malformed entries drop. */
const shapeNode = (entry: unknown): TreeNodeShape | null => {
  if (!isRecord(entry)) return null;
  const record = entry as Record<string, unknown>;
  const value: unknown = record["value"];
  if (typeof value !== "string") return null;
  const label: unknown = record["label"];
  const kids: unknown = record["children"];
  if (kids !== undefined && !Array.isArray(kids)) return null;
  let shaped: TreeNodeShape[] | undefined;
  if (Array.isArray(kids)) {
    const parsed: TreeNodeShape[] = [];
    for (const kid of kids) {
      const child = shapeNode(kid);
      if (child === null) return null;
      parsed.push(child);
    }
    shaped = parsed;
  }
  const node: Record<string, unknown> = {
    ...record,
    value,
    label: typeof label === "string" ? label : "",
  };
  // Absent children mark a loadable branch; a present key always holds the
  // shaped copy.
  if (shaped !== undefined) node["children"] = shaped;
  else delete node["children"];
  return node as TreeNodeShape;
}

/** The scope grammar has no recursive shape, so the collection parses here. */
export function nodesOf(raw: unknown): TreeNodeShape[] {
  const list: readonly unknown[] = typeof raw === "string"
    ? coerceJsonArray(raw, [])
    : Array.isArray(raw)
    ? raw
    : [];
  const out: TreeNodeShape[] = [];
  for (const entry of list) {
    const shaped = shapeNode(entry);
    if (shaped !== null) out.push(shaped);
  }
  return out;
}

const keysOf = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
};

export type TreeState = "idle" | "renaming";

export interface TreeContext {
  nodes: TreeNodeShape[];
  expandedValue: string[];
  selectedValue: string[];
  checkedValue: string[];
  focusedValue: string | null;
  renamingValue: string | null;
  loadingStatus: Record<string, "loading" | "loaded" | "error">;
  typeahead: string;
  typeaheadEnabled: boolean;
  selectionMode: "single" | "multiple";
  expandOnClick: boolean;
  rename: boolean;
  loadChildren: unknown;
}

export function initial(
  args: TreeArgs = {},
  authored: (name: string) => boolean = () => true,
): TreeContext {
  const written = (field: string): boolean =>
    authored(field) ||
    authored(defaultTwin(field)) ||
    (args as Record<string, unknown>)[defaultTwin(field)] !== undefined;
  return {
    nodes: nodesOf(args.nodes),
    expandedValue: written("expandedValue") ? keysOf(args.expandedValue) : [],
    selectedValue: written("selectedValue") ? keysOf(args.selectedValue) : [],
    checkedValue: written("checkedValue") ? keysOf(args.checkedValue) : [],
    focusedValue: null,
    renamingValue: null,
    loadingStatus: {},
    typeahead: "",
    typeaheadEnabled: written("typeahead") ? args.typeahead !== false : true,
    selectionMode: written("selectionMode")
      ? (args.selectionMode === "multiple" ? "multiple" : "single")
      : "single",
    expandOnClick: written("expandOnClick")
      ? args.expandOnClick !== false
      : true,
    rename: written("rename") ? args.rename !== false : true,
    loadChildren: args.loadChildren,
  };
}

export const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((v) => b.includes(v));

export { keysOf };
