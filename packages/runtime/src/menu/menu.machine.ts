import {
  attrParsers,
  type ApiOf,
  ariaHidden,
  ariaLabelledBy,
  ariaOrientation,
  type ComponentDef,
  defineComponent,
  disclosureTrigger,
  isComposing,
  isRecord,
  listSurface,
  optionRow,
  type ViewFor,
  type SlotViewFor,
  type AnchorPlacement,
} from "../runtime/index.ts";
import { ROVING_KEYS } from "../shared/keyboard.ts";
import { menuMachine } from "./menu.fsm.ts";

export { menuMachine } from "./menu.fsm.ts";
import {
  entriesOf,
  isMenuGroup,
  type MenuArgs,
  type MenuBlock,
  type MenuContext,
  type MenuEntry,
  type MenuRow,
  type MenuState,
} from "./menu.state.ts";
import type { MenuEvents } from "./menu.events.ts";

/** The machine owns open/closed, highlight, anchor point, and the open
 * submenu on this level; navigation targets computed from rows are sent in. */

type ScopeLike = ViewFor<MenuContext, MenuEvents, MenuState>;
type SlotLike<R> = SlotViewFor<R, MenuContext, MenuEvents, MenuState>;

const TYPEAHEAD_MS = 500;
const LONG_PRESS_MS = 700;
const SUBMENU_OPEN_DELAY_MS = 200;
const SUBMENU_CLOSE_DELAY_MS = 250;
const ANCHOR_PLACEMENT: AnchorPlacement = "bottom";
/** Gap between trigger and panel, in pixels (the `anchor` action's unit). */
const ANCHOR_OFFSET_PX = 8;

const toRow = (entry: MenuEntry): MenuRow | undefined => {
  if (!("value" in entry)) return undefined;
  const checked = entry.checked;
  const row: Record<string, unknown> = {
    ...entry,
    value: entry.value,
    label: entry.label,
    shortcut: entry.shortcut ?? "",
    icon: entry.icon,
    disabled: entry.disabled === true,
    checked: checked === undefined ? undefined : checked === true,
    children: entry.children ?? [],
  };
  delete row["separator"];
  delete row["group"];
  delete row["items"];
  return row as MenuRow;
};
const rowsByEntries = new WeakMap<readonly MenuEntry[], readonly MenuRow[]>();

const rowsOf = (entries: readonly MenuEntry[]): readonly MenuRow[] => {
  const hit = rowsByEntries.get(entries);
  if (hit !== undefined) return hit;
  const rows: MenuRow[] = buildRows(entries);
  rowsByEntries.set(entries, rows);
  return rows;
};

const buildRows = (entries: readonly MenuEntry[]): MenuRow[] => {
  const rows: MenuRow[] = [];
  for (const entry of entries) {
    if ("value" in entry) {
      const row = toRow(entry);
      if (row !== undefined) rows.push(row);
    } else if ("group" in entry) {
      for (const sub of entry.items) {
        const subEntry = sub;
        if (!("value" in subEntry)) continue;
        const row = toRow(subEntry);
        if (row !== undefined) rows.push(row);
      }
    }
  }
  return rows;
};

const blocksCache = new WeakMap<readonly MenuEntry[], readonly MenuBlock[]>();

const blocksOf = (entries: readonly MenuEntry[]): readonly MenuBlock[] => {
  const hit = blocksCache.get(entries);
  if (hit !== undefined) return hit;
  const built: MenuBlock[] = [];
  let label: string | null = null;
  let groupEntry: MenuEntry | undefined;
  let rows: MenuRow[] = [];
  const flush = (): void => {
    if (rows.length > 0) {
      const block = {
        ...groupEntry,
        id: `group:${built.length}`,
        label,
        rows,
        separator: false,
      };
      Reflect.deleteProperty(block, "group");
      Reflect.deleteProperty(block, "items");
      built.push(block);
      rows = [];
    }
    label = null;
    groupEntry = undefined;
  };
  for (const entry of entries) {
    if ("separator" in entry) {
      flush();
      const last = built[built.length - 1];
      if (last !== undefined) {
        built[built.length - 1] = { ...last, separator: true };
      }
      continue;
    }
    if (isMenuGroup(entry)) {
      flush();
      label = entry.group;
      groupEntry = entry;
      for (const item of entry.items) {
        const row = toRow(item);
        if (row !== undefined) rows.push(row);
      }
      flush();
      continue;
    }
    const row = toRow(entry);
    if (row !== undefined) rows.push(row);
  }
  flush();
  blocksCache.set(entries, built);
  return built;
};

const allRows = (context: MenuContext): readonly MenuRow[] =>
  blocksOf(context.entries).flatMap((block) => block.rows);

const enabledRows = (scope: ScopeLike): readonly MenuRow[] =>
  rowsOf(scope.context.entries).filter((row) => !row.disabled);

/** Neighbor, wrapping only when loopFocus holds. */
const neighbor = (
  scope: ScopeLike,
  value: string,
  direction: 1 | -1,
): string | null => {
  const order = enabledRows(scope);
  if (order.length === 0) return null;
  const at = order.findIndex((entry) => entry.value === value);
  if (at < 0) {
    return (direction > 0 ? order[0] : order[order.length - 1])?.value ?? null;
  }
  const loop = scope.context.loopFocus;
  const next = at + direction;
  if (next < 0) {
    return loop
      ? order[order.length - 1]?.value ?? null
      : order[at]?.value ?? null;
  }
  if (next >= order.length) {
    return loop ? order[0]?.value ?? null : order[at]?.value ?? null;
  }
  return order[next]?.value ?? null;
};

const rowByValue = (
  scope: ScopeLike,
  value: string | null,
): MenuRow | undefined =>
  value === null
    ? undefined
    : rowsOf(scope.context.entries).find((row) => row.value === value);

/** Keyed by bridge send: a def-built api may rebuild per tick, and a
 * fresh buffer would erase the typeahead sequence. */
const typeaheadByBridge = new WeakMap<object, { keys: string; at: number }>();
const typeaheadOf = (
  scope: ScopeLike,
): { keys: string; at: number } => {
  let state = typeaheadByBridge.get(scope.send);
  if (state === undefined) {
    state = { keys: "", at: 0 };
    typeaheadByBridge.set(scope.send, state);
  }
  return state;
};

const isMenuBlock = (value: unknown): value is MenuBlock =>
  isRecord(value) && Array.isArray(value["rows"]);

const isMenuRow = (value: unknown): value is MenuRow =>
  isRecord(value) && typeof value["value"] === "string" &&
  Array.isArray(value["children"]);

/** Built once per row per bridge: the scope reads live through proxies,
 * so a cached closure never goes stale. */
type RowHandlerSet = {
  readonly onPointerMove: (event: PointerEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
};
const rowHandlersByBridge = new WeakMap<
  object,
  WeakMap<MenuRow, RowHandlerSet>
>();
const cachedHandlers = (
  scope: ScopeLike,
  row: MenuRow,
  make: () => RowHandlerSet,
): RowHandlerSet => {
  let byRow = rowHandlersByBridge.get(scope.send);
  if (byRow === undefined) {
    byRow = new WeakMap();
    rowHandlersByBridge.set(scope.send, byRow);
  }
  const hit = byRow.get(row);
  if (hit !== undefined) return hit;
  const made = make();
  byRow.set(row, made);
  return made;
};

/** The press is over an open submenu level, whose rows handle their own hover. */
const withinSubmenuContent = (target: EventTarget | null): boolean =>
  typeof Element !== "undefined" && target instanceof Element &&
  target.closest('[data-part="submenu-content"]') !== null;

const rowHandlers = (scope: ScopeLike, row: MenuRow): RowHandlerSet =>
  cachedHandlers(scope, row, () => ({
    onPointerMove: (event: PointerEvent): void => {
      if (event.pointerType !== "mouse" || row.disabled) return;
      if (row.children.length > 0 && withinSubmenuContent(event.target)) {
        return;
      }
      scope.send({ type: "HIGHLIGHT", value: row.value });
    },
    onClick: (): void => {
      activate(scope, row);
    },
  }));

/** Hover highlights within the level, click selects: grandchildren
 * are not rendered, so a child always selects. */
const submenuRowHandlers = (scope: ScopeLike, row: MenuRow): RowHandlerSet =>
  cachedHandlers(scope, row, () => ({
    onPointerMove: (event: PointerEvent): void => {
      if (event.pointerType !== "mouse" || row.disabled) return;
      scope.send({ type: "SUBMENU_HIGHLIGHT", value: row.value });
    },
    onClick: (): void => {
      if (row.disabled) return;
      scope.send({ type: "ITEM_CLICK", value: row.value });
      if (scope.context.closeOnSelect) dismissSelf(scope, true);
    },
  }));

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** The press landed inside a focusable, so focus stays where it landed. */
const withinFocusable = (target: EventTarget | null): boolean =>
  typeof Element !== "undefined" && target instanceof Element &&
  target.closest(FOCUSABLE) !== null;

/** Escape and selection close back onto the trigger; an outside press leaves
 * focus where the pointer landed when that target can hold it. */
const dismissSelf = (scope: ScopeLike, restoreFocus: boolean): void => {
  scope.send({ type: "CLOSE", restoreFocus });
};

const typeaheadMatch = (scope: ScopeLike, key: string): void => {
  const buffer = typeaheadOf(scope);
  const now = Date.now();
  buffer.keys = now - buffer.at < TYPEAHEAD_MS ? buffer.keys + key : key;
  buffer.at = now;
  const needle = buffer.keys.toLowerCase();
  const match = rowsOf(scope.context.entries)
    .find((row) => !row.disabled && row.label.toLowerCase().startsWith(needle));
  if (match !== undefined) {
    scope.send({ type: "HIGHLIGHT", value: match.value });
  }
};

const isPrintable = (event: KeyboardEvent): boolean =>
  event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;

const openSubmenu = (scope: ScopeLike, value: string): void => {
  scope.send({ type: "SUBMENU_OPEN", value });
};

const activate = (scope: ScopeLike, row: MenuRow): void => {
  if (row.disabled) return;
  if (row.children.length > 0) {
    openSubmenu(scope, row.value);
    return;
  }
  scope.send({ type: "ITEM_CLICK", value: row.value });
  if (scope.context.closeOnSelect) dismissSelf(scope, true);
};

/** Direction is read from the styled target at gesture time, never stored;
 * `dir` swaps only the horizontal arrows. */
const targetDirection = (event: KeyboardEvent): "ltr" | "rtl" => {
  const target = event.target;
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return "ltr";
  }
  try {
    return target.ownerDocument?.defaultView?.getComputedStyle(target)
        .direction === "rtl"
      ? "rtl"
      : "ltr";
  } catch {
    return "ltr";
  }
};

const resolveKey = (event: KeyboardEvent): string => {
  if (targetDirection(event) !== "rtl") return event.key;
  if (event.key === "ArrowLeft") return "ArrowRight";
  if (event.key === "ArrowRight") return "ArrowLeft";
  return event.key;
};

const onContentKeydown = (scope: ScopeLike, event: KeyboardEvent): void => {
  if (event.defaultPrevented || isComposing(event)) return;
  const key = resolveKey(event);
  // An open level owns the arrows: DOM focus stays on the parent content
  // (the level mounts after settled runs), so the parent routes every key
  // to the level while one is open; back-out returns highlight to the parent.
  const openValue = scope.context.openSubmenu;
  if (openValue !== null) {
    const parent = rowByValue(scope, openValue);
    if (parent !== undefined) {
      onSubmenuKeydown(scope, parent, event);
      return;
    }
  }
  const current = scope.context.highlightedValue;
  // Horizontal arrows are structural (submenu in/out), not roving:
  // they bypass the intent table, which only knows next/prev/first/last.
  if (key !== "ArrowRight" && key !== "ArrowLeft") {
    const intent = ROVING_KEYS[key];
    if (intent !== undefined) {
      if (intent.intent === "next" || intent.intent === "prev") {
        const next = neighbor(
          scope,
          current ?? "",
          intent.intent === "next" ? 1 : -1,
        );
        if (next !== null) {
          event.preventDefault();
          scope.send({ type: "HIGHLIGHT", value: next });
        }
        return;
      }
      if (intent.intent === "first" || intent.intent === "last") {
        event.preventDefault();
        const list = enabledRows(scope);
        const row = intent.intent === "first" ? list[0] : list[list.length - 1];
        if (row !== undefined) {
          scope.send({ type: "HIGHLIGHT", value: row.value });
        }
        return;
      }
    }
  }
  switch (key) {
    case "ArrowRight": {
      const row = rowByValue(scope, current);
      if (row !== undefined && row.children.length > 0) {
        openSubmenu(scope, row.value);
      }
      break;
    }
    case "Enter": {
      const row = rowByValue(scope, current);
      if (row !== undefined) activate(scope, row);
      break;
    }
    case " ": {
      if (typeaheadOf(scope).keys.length > 0) {
        typeaheadMatch(scope, event.key);
        break;
      }
      const row = rowByValue(scope, current);
      if (row !== undefined) activate(scope, row);
      break;
    }
    default:
      if (scope.context.typeahead && isPrintable(event)) {
        typeaheadMatch(scope, event.key);
      } else return;
      break;
  }
  event.preventDefault();
};

/** Arrows stay in the level and preventDefault, so the parent content
 * handler skips keys the level already handled. */
const onSubmenuKeydown = (
  scope: ScopeLike,
  parent: MenuRow,
  event: KeyboardEvent,
): void => {
  if (event.defaultPrevented || isComposing(event)) return;
  const rows = rowsOf(parent.children).filter((row) => !row.disabled);
  if (rows.length === 0) return;
  const current = scope.context.highlightedValue;
  const at = rows.findIndex((row) => row.value === current);
  const move = (next: MenuRow | undefined): void => {
    if (next === undefined) return;
    event.preventDefault();
    scope.send({ type: "SUBMENU_HIGHLIGHT", value: next.value });
  };
  switch (resolveKey(event)) {
    case "ArrowDown":
      move(rows[at < 0 ? 0 : (at + 1) % rows.length]);
      return;
    case "ArrowUp":
      move(rows[at < 0 ? rows.length - 1 : (at - 1 + rows.length) % rows.length]);
      return;
    case "Home":
      move(rows[0]);
      return;
    case "End":
      move(rows[rows.length - 1]);
      return;
    case "ArrowLeft":
      event.preventDefault();
      scope.send({ type: "SUBMENU_CLOSE" });
      scope.send({ type: "HIGHLIGHT", value: parent.value });
      return;
    case "Enter":
    case " ": {
      const row = rows.find((entry) => entry.value === current);
      if (row === undefined) return;
      event.preventDefault();
      scope.send({ type: "ITEM_CLICK", value: row.value });
      if (scope.context.closeOnSelect) dismissSelf(scope, true);
      return;
    }
    default:
      return;
  }
};

const onTriggerKeydown = (scope: ScopeLike, event: KeyboardEvent): void => {
  if (event.defaultPrevented || isComposing(event)) return;
  const open = scope.state === "open";
  const openItem = (from: "first" | "last"): void => {
    scope.send({ type: "TRIGGER_CLICK" });
    const list = enabledRows(scope);
    const row = from === "first" ? list[0] : list[list.length - 1];
    if (row !== undefined) scope.send({ type: "HIGHLIGHT", value: row.value });
  };
  switch (event.key) {
    case "ArrowDown":
    case "Enter":
    case " ":
      if (open) {
        const next = neighbor(scope, scope.context.highlightedValue ?? "", 1);
        if (next !== null) scope.send({ type: "HIGHLIGHT", value: next });
      } else openItem("first");
      break;
    case "ArrowUp":
      if (open) {
        const next = neighbor(scope, scope.context.highlightedValue ?? "", -1);
        if (next !== null) scope.send({ type: "HIGHLIGHT", value: next });
      } else openItem("last");
      break;
    case "Escape":
      if (open) dismissSelf(scope, true);
      break;
    default:
      return;
  }
  event.preventDefault();
};

/** One spelling of the open/closed data-state every part carries. */
const stateOf = (scope: ScopeLike): "open" | "closed" =>
  scope.state === "open" ? "open" : "closed";

const rowPresentation = (row: MenuRow, highlighted: boolean) => ({
  role: row.checked === undefined ? "menuitem" : "menuitemcheckbox",
  ...optionRow({
    ...(row.checked === undefined ? {} : { checked: row.checked }),
    ...(row.disabled ? { disabled: true } : {}),
  }),
  ...(row.disabled ? { "data-disabled": "" } : {}),
  ...(highlighted ? { "data-highlighted": "" } : {}),
});

export const def = {
  name: "menu",
  elementProps: {
    closeOnSelect: attrParsers.bool,
    composite: attrParsers.bool,
    items: attrParsers["object[]"],
    loopFocus: attrParsers.bool,
    typeahead: attrParsers.bool,
  },
  machine: (args: MenuArgs, authored: (name: string) => boolean) =>
    menuMachine(args, authored),
  start: (props, authored) => {
    if (authored("open")) return props["open"] === true ? "open" : "closed";
    return props["defaultOpen"] === true ? "open" : "closed";
  },
  reconcile: ({ state, parsed, authored, send }) => {
    // Items arrive as a host write: every reconcile re-seeds them.
    const entries = entriesOf(parsed["items"]);
    send({ type: "ENTRIES.SET", entries });
    // The prop drives the machine's STATE, not a context field, so it
    // cannot travel as a contract entry — the reconcile keeps it.
    if (!authored("open")) return false;
    const open = parsed["open"] === true;
    if (open === (state === "open")) return false;
    send({ type: open ? "CONTROLLED_OPEN" : "CONTROLLED_CLOSE" });
    return true;
  },
  parts: {
    trigger: {
      attrs: (scope: ScopeLike) => {
        const open = scope.state === "open";
        return {
          type: "button",
          id: scope.id("trigger"),
          ...disclosureTrigger(scope, {
            expanded: open,
            hasPopup: scope.context.composite ? "menu" : "dialog",
            controls: { part: "content" },
          }),
          "data-state": open ? "open" : "closed",
          onClick: (): void => {
            if (scope.state === "open") {
              dismissSelf(scope, true);
              return;
            }
            scope.send({ type: "TRIGGER_CLICK" });
          },
          onKeydown: (event: KeyboardEvent): void =>
            onTriggerKeydown(scope, event),
        };
      },
    },
    triggerIndicator: {
      variants: (scope: ScopeLike) => ({
        open: scope.state === "open",
      }),
      attrs: (scope: ScopeLike) => ({
        ...ariaHidden(true),
        "data-state": stateOf(scope),
      }),
    },
    contextTrigger: {
      attrs: (scope: ScopeLike) => ({
        onContextMenu: (event: MouseEvent): void => {
          event.preventDefault();
          scope.send({
            type: "CONTEXT_MENU",
            point: { x: event.clientX, y: event.clientY },
          });
        },
        "use:long-press": {
          delay: LONG_PRESS_MS,
          onPress: (point: { x: number; y: number }): void => {
            scope.send({ type: "CONTEXT_MENU", point });
          },
        },
      }),
    },
    positioner: {
      attrs: (scope: ScopeLike) => ({
        id: scope.id("positioner"),
        "data-state": stateOf(scope),
        hidden: scope.state === "open" ? undefined : true,
        "use:anchor": { placement: ANCHOR_PLACEMENT, offset: ANCHOR_OFFSET_PX },
      }),
    },
    content: {
      attrs: (scope: ScopeLike) => {
        const highlightedValue = scope.context.highlightedValue;
        const openValue = scope.context.openSubmenu;
        const inLevel = openValue !== null && highlightedValue !== null &&
          rowsOf(
            rowByValue(scope, openValue)?.children ?? [],
          ).some((row) => row.value === highlightedValue);
        return {
          id: scope.id("content"),
          role: scope.context.composite ? "menu" : "dialog",
          tabindex: 0,
          ...listSurface(scope, {
            activeDescendant: highlightedValue === null
              ? undefined
              : inLevel
              ? { part: "submenuItem", slot: highlightedValue }
              : { part: "item", slot: highlightedValue },
            labelledBy: { part: "trigger" },
          }),
          "data-state": stateOf(scope),
          onKeydown: (event: KeyboardEvent): void =>
            onContentKeydown(scope, event),
          "use:dismissable": {
            excludeId: scope.id("trigger"),
            onOutside: (event: PointerEvent): void => {
              if (scope.state !== "open") return;
              dismissSelf(
                scope,
                !(withinFocusable(event.target) || event.button === 2),
              );
            },
            onEscape: (): void => {
              if (scope.state !== "open") return;
              dismissSelf(scope, true);
            },
          },
        };
      },
    },
  },
  slots: {
    itemGroup: {
      id: "item-group",
      indexes: (context) => blocksOf(context.entries),
      attrs: (scope: SlotLike<MenuBlock>) => {
        const block = scope.slot;
        return {
          id: scope.id("itemGroup", block.id),
          role: "group",
          ...ariaLabelledBy(
            scope,
            block.label === null
              ? undefined
              : { part: "itemGroupLabel", slot: block.id },
          ),
        };
      },
    },
    itemGroupLabel: {
      id: "item-group-label",
      indexes: (context) => blocksOf(context.entries),
      attrs: (scope: SlotLike<MenuBlock>) => {
        const block = scope.slot;
        return {
          id: scope.id("itemGroupLabel", block.id),
          hidden: block.label === null,
        };
      },
    },
    item: {
      indexes: (context) =>
        allRows(context),
      variants: (scope: SlotLike<MenuRow>) => ({
        disabled: scope.slot.disabled === true,
        highlighted: scope.context.highlightedValue === scope.slot.value,
      }),
      attrs: (scope: SlotLike<MenuRow>) => {
        const row = scope.slot;
        const ctx = scope.context;
        const hasChildren = row.children.length > 0;
        const expanded = ctx.openSubmenu === row.value;
        const highlighted = ctx.highlightedValue === row.value;
        const bag: Record<string, unknown> = {
          id: scope.id("item", row.value),
          "data-value": row.value,
          ...rowPresentation(row, highlighted),
          ...rowHandlers(scope, row),
        };
        if (hasChildren) {
          const trigger = disclosureTrigger(scope, {
            expanded,
            hasPopup: scope.context.composite ? "menu" : "dialog",
            controls: { part: "submenuContent", slot: row.value },
          });
          bag["aria-haspopup"] = trigger["aria-haspopup"];
          bag["aria-expanded"] = trigger["aria-expanded"];
          bag["aria-controls"] = trigger["aria-controls"];
          bag["data-state"] = expanded ? "open" : "closed";
          bag["use:hover-delay"] = {
            openDelay: SUBMENU_OPEN_DELAY_MS,
            closeDelay: SUBMENU_CLOSE_DELAY_MS,
            onOpen: (): void =>
              scope.send({ type: "SUBMENU_OPEN", value: row.value }),
            onClose: (): void => {
              if (scope.context.highlightedValue === row.value) {
                scope.send({ type: "SUBMENU_CLOSE" });
              }
            },
          };
        }
        return bag;
      },
    },
    itemText: {
      indexes: (context) =>
        allRows(context),
      attrs: () => ({}),
    },
    itemIndicator: {
      indexes: (context) =>
        allRows(context),
      variants: (scope: SlotLike<MenuRow>) => ({
        checked: scope.slot.checked === true,
      }),
      attrs: (scope: SlotLike<MenuRow>) => {
        const row = scope.slot;
        return {
          ...ariaHidden(true),
          "data-checked": row.checked === true ? "" : undefined,
        };
      },
    },
    itemShortcut: {
      indexes: (context) =>
        allRows(context),
      attrs: (scope: SlotLike<MenuRow>) => ({
        hidden: scope.slot.shortcut.length === 0,
      }),
    },
    itemSubmenuIndicator: {
      indexes: (context) =>
        allRows(context),
      variants: (scope: SlotLike<MenuRow>) => ({
        open: scope.context.openSubmenu === scope.slot.value,
      }),
      attrs: (scope: SlotLike<MenuRow>) => {
        const row = scope.slot;
        return {
          ...ariaHidden(true),
          // Self-state, not a group variant: Uno compiles
          // group-data-[state=open] into a selector lightningcss rejects
          // as a dangling combinator.
          "data-state": scope.context.openSubmenu === row.value
            ? "open"
            : "closed",
          hidden: row.children.length === 0,
        };
      },
    },
    separator: {
      indexes: (context) => blocksOf(context.entries),
      attrs: (scope: SlotLike<MenuBlock>) => ({
        role: "separator",
        ...ariaOrientation("horizontal"),
        hidden: !scope.slot.separator,
      }),
    },
    // Inline in the parent's recipe: one machine owns both levels, so no
    // child instance mounts and no JSON crosses an element boundary.
    submenuContent: {
      id: "submenu-content",
      indexes: (context) =>
        allRows(context),
      attrs: (scope: SlotLike<MenuRow>) => {
        const row = scope.slot;
        return {
          id: scope.id("submenuContent", row.value),
          role: scope.context.composite ? "menu" : "dialog",
          tabindex: 0,
          ...ariaLabelledBy(scope, { part: "item", slot: row.value }),
          "data-state": scope.context.openSubmenu === row.value
            ? "open"
            : "closed",
          "use:hover-delay": {
            closeDelay: SUBMENU_CLOSE_DELAY_MS,
            onClose: (): void => {
              const at = scope.context.highlightedValue;
              if (rowsOf(row.children).some((child) => child.value === at)) {
                scope.send({ type: "SUBMENU_CLOSE" });
              }
            },
          },
          onKeydown: (event: KeyboardEvent): void =>
            onSubmenuKeydown(scope, row, event),
        };
      },
    },
    submenuItem: {
      id: "submenu-item",
      indexes: (context) =>
        allRows(context).flatMap(
          (row) => rowsOf(row.children),
        ),
      variants: (scope: SlotLike<MenuRow>) => ({
        disabled: scope.slot.disabled === true,
        highlighted: scope.context.highlightedValue === scope.slot.value,
      }),
      attrs: (scope: SlotLike<MenuRow>) => {
        const row = scope.slot;
        return {
          id: scope.id("submenuItem", row.value),
          ...rowPresentation(
            row,
            scope.context.highlightedValue === row.value,
          ),
          ...submenuRowHandlers(scope, row),
        };
      },
    },
  },
  commands: {
    open: { event: () => ({ type: "OPEN" as const }) },
    close: { event: () => ({ type: "CLOSE" as const }) },
    setHighlighted: {
      event: ([value]: [value: string | null]) => ({
        type: "HIGHLIGHT" as const,
        value,
      }),
    },
  },
  readers: {
    isOpen: { read: (_context, state) => state === "open" },
    highlightedValue: {
      read: (context: MenuContext) => context.highlightedValue,
    },
    openSubmenu: {
      read: (context: MenuContext) => context.openSubmenu,
    },
  },
  methods: {
    getBlocks: {
      call: (context: MenuContext) => blocksOf(context.entries),
    },
    getRows: {
      call: (
        _context: MenuContext,
        _state,
        [block]: [block: MenuBlock],
      ): readonly MenuRow[] => {
        if (!isMenuBlock(block)) return [];
        return block.rows;
      },
    },
    getSubmenuBlocks: {
      call: (
        _context: MenuContext,
        _state,
        [row]: [row: MenuRow],
      ): readonly MenuBlock[] => {
        if (!isMenuRow(row)) return [];
        // Qualify ids: the level renders beside its parent's blocks, or
        // the group's label points at the wrong element.
        return blocksOf(row.children).map((block) => ({
          ...block,
          id: `${row.value}:${block.id}`,
        }));
      },
    },
  },
  events: {
    "open-change": {
      prop: "onOpenChange",
      watch: (_context: MenuContext, state) => [state === "open"],
      detail: (watched: readonly [boolean]) => ({ open: watched[0] }),
    },
    select: {
      prop: "onSelect",
      watch: () => [],
      detail: (watched: readonly [string]) => ({ value: watched[0] }),
      select: (event) => {
        if (event.type !== "ITEM_CLICK") return null;
        const value = event["value"];
        if (typeof value !== "string") return null;
        return { value };
      },
    },
    "highlight-change": {
      prop: "onHighlightChange",
      watch: (context: MenuContext) => [context.highlightedValue],
      detail: (watched: readonly [string | null]) => ({
        highlightedValue: watched[0],
      }),
    },
  },
  settled: ({ event, before, after, focus }) => {
    if (event.type === "HIGHLIGHT") {
      const value = event["value"];
      if (typeof value === "string") focus("item", value);
    } else if (event.type === "SUBMENU_HIGHLIGHT") {
      const value = event["value"];
      if (typeof value === "string") focus("submenuItem", value);
    } else if (event.type === "TRIGGER_CLICK" || event.type === "OPEN") {
      focus("content");
    } else if (
      event.type === "CLOSE" &&
      event.restoreFocus === true &&
      before.state === "open" &&
      after.state === "closed"
    ) {
      focus("trigger");
    }
  },
} satisfies ComponentDef<
  MenuContext,
  MenuEvents,
  Record<string, unknown>,
  MenuArgs,
  MenuState
>;

export type MenuApi = ApiOf<typeof def>;
/** Menu for opening an anchored menu and selecting items, including submenus. Includes trigger, positioner, content and item/group slots. */
export const menu = defineComponent(def);
