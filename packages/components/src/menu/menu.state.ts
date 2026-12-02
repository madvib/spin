import { coerceJsonArray, isRecord } from "@spinjs/components/runtime";

export interface MenuItemData {
  readonly value: string;
  readonly label: string;
  readonly shortcut?: string | undefined;
  readonly icon?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly checked?: boolean | undefined;
  readonly children?: readonly MenuEntry[] | undefined;
  readonly [key: string]: unknown;
}
export interface MenuSeparatorData {
  readonly separator: true;
}

export interface MenuGroupData {
  readonly group: string;
  readonly items: readonly MenuEntry[];
  readonly [key: string]: unknown;
}

export type MenuEntry = MenuItemData | MenuSeparatorData | MenuGroupData;

/**
 * Public input shapes: plain structure with no index signature, so named
 * external interfaces (which never carry one) assign without casts.
 * Recursion stays in the input type, covering grouped and nested inputs.
 */
export interface MenuItemInput {
  readonly value: string;
  readonly label: string;
  readonly shortcut?: string | undefined;
  readonly icon?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly checked?: boolean | undefined;
  readonly children?: readonly MenuEntryInput[] | undefined;
}
export interface MenuGroupInput {
  readonly group: string;
  readonly items: readonly MenuEntryInput[];
}

/**
 * Public menu input. The plain members accept named interfaces with known
 * fields only; the `& Record<string, unknown>` members accept inline
 * literals carrying extra app metadata. Outputs stay `MenuEntry`, so app
 * fields remain readable after parsing.
 */
export type MenuEntryInput =
  | MenuItemInput
  | MenuSeparatorData
  | MenuGroupInput
  | (MenuItemInput & Record<string, unknown>)
  | (MenuGroupInput & Record<string, unknown>);

/**
 * Presence plus type: the index signatures admit every key, so `in` alone
 * no longer isolates a variant. The checks mirror parseEntry, so only real
 * groups narrow — an item carrying a stray `group` field does not.
 */
export const isMenuGroup = (entry: MenuEntry): entry is MenuGroupData => {
  if (!("group" in entry)) return false;
  const record: Record<string, unknown> = entry;
  return typeof record["group"] === "string" && Array.isArray(record["items"]);
};

export interface MenuRow {
  readonly value: string;
  readonly label: string;
  readonly shortcut: string;
  readonly icon: string | undefined;
  readonly disabled: boolean;
  readonly checked: boolean | undefined;
  readonly children: readonly MenuEntry[];
  readonly [key: string]: unknown;
}
export interface MenuBlock {
  readonly id: string;
  readonly label: string | null;
  readonly rows: readonly MenuRow[];
  readonly separator: boolean;
  readonly [key: string]: unknown;
}

export interface MenuArgs {
  items?: string | readonly MenuEntryInput[];
  loopFocus?: boolean;
  closeOnSelect?: boolean;
  typeahead?: boolean;
  composite?: boolean;
}

export type MenuState = "closed" | "open";

export interface MenuContext {
  highlightedValue: string | null;
  openSubmenu: string | null;
  anchorPoint: { x: number; y: number } | null;
  loopFocus: boolean;
  closeOnSelect: boolean;
  typeahead: boolean;
  composite: boolean;
  readonly entries: readonly MenuEntry[];
}
function parseEntry(raw: unknown): MenuEntry | undefined {
  if (!isRecord(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  if (record["separator"] === true) return { separator: true };
  const group = record["group"];
  const items = record["items"];
  if (typeof group === "string" && Array.isArray(items)) {
    const parsed: MenuEntry[] = [];
    for (const item of items) {
      const entry = parseEntry(item);
      if (entry !== undefined) parsed.push(entry);
    }
    const out: Record<string, unknown> = { ...record, group, items: parsed };
    // Variant discriminants must not cross into a different entry kind.
    delete out["value"];
    delete out["label"];
    delete out["shortcut"];
    delete out["icon"];
    delete out["disabled"];
    delete out["checked"];
    delete out["children"];
    delete out["separator"];
    return out as MenuGroupData;
  }
  const value = record["value"];
  const label = record["label"];
  if (typeof value !== "string" || typeof label !== "string") return undefined;
  let children: readonly MenuEntry[] | undefined;
  if (Array.isArray(record["children"])) {
    const parsed: MenuEntry[] = [];
    for (const child of record["children"]) {
      const entry = parseEntry(child);
      if (entry !== undefined) parsed.push(entry);
    }
    children = parsed;
  }
  const row: Record<string, unknown> = { ...record, value, label };
  // Variant discriminants must not cross into a different entry kind.
  delete row["separator"];
  delete row["group"];
  delete row["items"];
  if (typeof record["shortcut"] === "string") row["shortcut"] = record["shortcut"];
  else delete row["shortcut"];
  if (typeof record["icon"] === "string") row["icon"] = record["icon"];
  else delete row["icon"];
  if (typeof record["disabled"] === "boolean") row["disabled"] = record["disabled"];
  else delete row["disabled"];
  if (typeof record["checked"] === "boolean") row["checked"] = record["checked"];
  else delete row["checked"];
  if (children !== undefined) row["children"] = children;
  else delete row["children"];
  return row as MenuItemData;
}
export function entriesOf(raw: unknown): readonly MenuEntry[] {
  const source: readonly unknown[] = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
    ? coerceJsonArray(raw, [])
    : [];
  const entries: MenuEntry[] = [];
  for (const item of source) {
    const entry = parseEntry(item);
    if (entry !== undefined) entries.push(entry);
  }
  return entries;
}

export function initial(
  args: MenuArgs = {},
  _authored: (name: string) => boolean = () => false,
): MenuContext {
  void _authored;
  return {
    highlightedValue: null,
    openSubmenu: null,
    anchorPoint: null,
    loopFocus: args.loopFocus === true,
    closeOnSelect: args.closeOnSelect ?? true,
    typeahead: args.typeahead ?? true,
    composite: args.composite ?? true,
    entries: entriesOf(args.items),
  };
}
