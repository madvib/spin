import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaControls,
  ariaHidden,
  ariaLabelledBy,
  type ComponentDef,
  defineComponent,
  disclosureTrigger,
  isComposing,
  isRecord,
  optionRow,
  type ViewFor,
  type SlotViewFor,
} from "../runtime/index.ts";
import type { TreeState } from "./tree-view.state.ts";
import { treeViewMachine } from "./tree-view.fsm.ts";

export { treeViewMachine } from "./tree-view.fsm.ts";
import type {
  TreeArgs,
  TreeContext,
  TreeNodeShape,
} from "./tree-view.state.ts";
import type { TreeEvents } from "./tree-view.events.ts";
import { nodesOf } from "./tree-view.state.ts";

const TYPEAHEAD_WINDOW_MS = 500;
/** One indent column: 0.875rem == 14px at the 16px root. */
const INDENT_STEP_REM = 0.875;
const INDENT_STEP_PX = 14;

/** Visible rows derive from the tree plus `expandedValue`, here rather than in the machine. */

export interface TreeNode {
  readonly value: string;
  readonly label: string;
  readonly children?: readonly TreeNode[] | undefined;
  readonly [key: string]: unknown;
}

export interface VisibleRow {
  readonly node: TreeNode;
  readonly depth: number;
  readonly indexPath: number[];
}

export interface TreeItemState {
  readonly expanded: boolean;
  readonly selected: boolean;
  readonly focused: boolean;
  readonly checked: boolean;
  readonly loading: boolean;
  readonly branch: boolean;
  readonly renaming: boolean;
}

type ScopeLike = ViewFor<TreeContext, TreeEvents, TreeState>;
type SlotLike<R> = SlotViewFor<R, TreeContext, TreeEvents, TreeState>;

type IdFn = (part: string, slot?: unknown) => string;

/** Host hook for lazy branches: set as a property on the element. */
type LoadChildren = (
  value: string,
) => Promise<readonly TreeNodeShape[]> | readonly TreeNodeShape[] | void;

const isLoadChildren = (value: unknown): value is LoadChildren =>
  typeof value === "function";

const inputValue = (target: EventTarget | null): string => {
  if (!isRecord(target)) return "";
  const value: unknown = target["value"];
  return typeof value === "string" ? value : "";
};

const setRootNodes = (scope: ScopeLike, json: string): void => {
  const root: unknown = scope.root();
  if (root === null || typeof root !== "object") return;
  (root as Record<string, unknown>)["nodes"] = json;
};

/** The TreeCollection replacement: the visible-row list. */
const flatten = (
  nodes: readonly TreeNode[],
  expanded: readonly string[],
): readonly VisibleRow[] => {
  const rows: VisibleRow[] = [];
  const walk = (
    list: readonly TreeNode[],
    depth: number,
    indexPath: number[],
  ): void => {
    for (let i = 0; i < list.length; i++) {
      const node = list[i];
      if (node === undefined) continue;
      const path = [...indexPath, i];
      rows.push({ node, depth, indexPath: path });
      const kids = node.children;
      if (
        kids !== undefined && kids.length > 0 && expanded.includes(node.value)
      ) {
        walk(kids, depth + 1, path);
      }
    }
  };
  walk(nodes, 0, []);
  return rows;
};

/** Visible rows memoized on the nodes' identity and the expansion: fresh
 * rows per move would re-stamp every node and orphan gestures in flight. */
const rowsCache = new WeakMap<
  readonly TreeNode[],
  Map<string, readonly VisibleRow[]>
>();
const rowsOf = (
  nodes: readonly TreeNode[],
  expanded: readonly string[],
): readonly VisibleRow[] => {
  const key = expanded.join(" ");
  let byKey = rowsCache.get(nodes);
  if (byKey === undefined) {
    byKey = new Map();
    rowsCache.set(nodes, byKey);
  }
  const hit = byKey.get(key);
  if (hit !== undefined) return hit;
  const rows = flatten(nodes, expanded);
  byKey.set(key, rows);
  return rows;
};

// Branch convention: `children: []` is a leaf; the key's ABSENCE is a
// loadable branch — lazy nodes declare no children at all.
const isBranchRow = (
  row: VisibleRow,
  loadable: boolean,
): boolean => {
  const children = row.node.children;
  if (children === undefined) return loadable;
  return children.length > 0;
};

const itemStateOf = (
  scope: ScopeLike,
  row: VisibleRow,
): TreeItemState => {
  const ctx = scope.context;
  return {
    expanded: ctx.expandedValue.includes(row.node.value),
    selected: ctx.selectedValue.includes(row.node.value),
    focused: ctx.focusedValue === row.node.value,
    checked: ctx.checkedValue.includes(row.node.value),
    loading: ctx.loadingStatus[row.node.value] === "loading",
    branch: isBranchRow(row, isLoadChildren(scope.context.loadChildren)),
    renaming: ctx.renamingValue === row.node.value,
  };
};

const iconKind = (
  scope: ScopeLike,
  row: VisibleRow,
): "branch-open" | "branch-closed" | "leaf" => {
  const state = itemStateOf(scope, row);
  if (!state.branch) return "leaf";
  return state.expanded ? "branch-open" : "branch-closed";
};

const stateAttrs = (state: TreeItemState): Record<string, unknown> => {
  const attrs: Record<string, unknown> = {
    "data-state": state.expanded ? "open" : "closed",
  };
  if (state.selected) attrs["data-selected"] = "";
  if (state.focused) attrs["data-focus"] = "";
  if (state.checked) attrs["data-checked"] = "";
  if (state.renaming) attrs["data-renaming"] = "";
  return attrs;
};

/**
 * Lazy branches: expanding a row with no children asks the host to load
 * them. The host owns the data (it rewrites the `nodes` property); the
 * machine owns the loading marker. LOAD_DONE is sent even on a rejected
 * load, so the spinner clears rather than sticking.
 */
const ensureChildren = (scope: ScopeLike, value: string): void => {
  const ctx = scope.context;
  const nodes = scope.context.nodes;
  const node = rowsOf(nodes, ctx.expandedValue).find((row) =>
    row.node.value === value
  )?.node;
  if (
    node === undefined ||
    (node.children !== undefined && node.children.length > 0)
  ) return;
  const load: unknown = scope.context.loadChildren;
  if (!isLoadChildren(load)) return;
  scope.send({ type: "NODE.LOAD_START", value });
  void (async () => {
    let grafted: readonly TreeNodeShape[] | undefined;
    try {
      const loaded = await load(value);
      if (Array.isArray(loaded)) {
        const added = nodesOf(loaded);
        grafted = added;
        const graft = (list: readonly TreeNodeShape[]): TreeNodeShape[] =>
          list.map((item) =>
            item.value === value
              ? { ...item, children: [...(item.children ?? []), ...added] }
              : item.children !== undefined
              ? { ...item, children: graft(item.children) }
              : item
          );
        // The tree crosses the prop channel as JSON text; lazy grafting
        // writes the host's data back the same way it arrived.
        setRootNodes(scope, JSON.stringify(graft(nodes)));
      }
    } catch {
      // A failed load leaves the branch empty; the spinner clears anyway.
    } finally {
      scope.send(
        grafted !== undefined
          ? { type: "NODE.LOAD_DONE", value, children: grafted }
          : { type: "NODE.LOAD_DONE", value },
      );
    }
  })();
};

/** Typeahead buffers, keyed per bridge: printable keys accumulate within
 * TYPEAHEAD_WINDOW_MS, and the first visible label match wins. */
const typeaheadByBridge = new WeakMap<IdFn, { keys: string; at: number }>();
const typeaheadOf = (scope: ScopeLike): { keys: string; at: number } => {
  let buffer = typeaheadByBridge.get(scope.id);
  if (buffer === undefined) {
    buffer = { keys: "", at: 0 };
    typeaheadByBridge.set(scope.id, buffer);
  }
  return buffer;
};

const rowKeydown = (
  scope: ScopeLike,
  row: VisibleRow,
  event: KeyboardEvent,
): void => {
  if (event.defaultPrevented || isComposing(event)) return;
  const ctx = scope.context;
  const nodes = scope.context.nodes;
  const rows = rowsOf(nodes, ctx.expandedValue);
  const at = rows.findIndex((r) => r.node.value === row.node.value);
  const loadable = isLoadChildren(scope.context.loadChildren);
  const branch = isBranchRow(row, loadable);
  const expanded = ctx.expandedValue.includes(row.node.value);
  const multiple = ctx.selectionMode === "multiple";
  const shift = event.shiftKey && multiple;
  const valueAt = (index: number): string | null =>
    index >= 0 && index < rows.length ? rows[index]?.node.value ?? null : null;
  const move = (index: number, extend: boolean): void => {
    const value = valueAt(index);
    if (value !== null) {
      scope.send({ type: "NODE.FOCUS", value });
      if (extend) {
        scope.send({ type: "NODE.CLICK", value, shiftKey: true });
      }
    }
  };
  switch (event.key) {
    case "ArrowDown":
      move(at + 1, shift);
      break;
    case "ArrowUp":
      move(at - 1, shift);
      break;
    case "ArrowRight":
      if (branch && !expanded) {
        scope.send({ type: "BRANCH.TOGGLE", value: row.node.value });
        ensureChildren(scope, row.node.value);
      } else if (branch) {
        move(at + 1, false);
      }
      break;
    case "ArrowLeft":
      if (branch && expanded) {
        scope.send({ type: "BRANCH.TOGGLE", value: row.node.value });
      } else if (row.depth > 0) {
        const parent = [...rows.slice(0, at)].reverse().find((r) =>
          r.depth === row.depth - 1
        );
        const parentValue = parent !== undefined ? parent.node.value : null;
        if (parentValue !== null) {
          scope.send({ type: "NODE.FOCUS", value: parentValue });
        }
      }
      break;
    case "Home":
      move(0, shift);
      break;
    case "End":
      move(rows.length - 1, shift);
      break;
    case "Enter":
      scope.send(
        branch && ctx.expandOnClick
          ? { type: "BRANCH_NODE.CLICK", value: row.node.value }
          : { type: "NODE.CLICK", value: row.node.value },
      );
      if (branch && !expanded) ensureChildren(scope, row.node.value);
      break;
    case " ":
      scope.send({ type: "NODE.CLICK", value: row.node.value });
      break;
    case "*":
      scope.send({
        type: "EXPANDED.SET",
        value: rows.filter((r) => isBranchRow(r, loadable)).map((r) =>
          r.node.value
        ),
      });
      break;
    case "F2":
      if (ctx.rename) {
        scope.send({ type: "NODE.RENAME", value: row.node.value });
      }
      break;
    default:
      if (
        scope.context.typeaheadEnabled && event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey
      ) {
        const buffer = typeaheadOf(scope);
        const now = Date.now();
        buffer.keys = now - buffer.at < TYPEAHEAD_WINDOW_MS
          ? buffer.keys + event.key
          : event.key;
        buffer.at = now;
        const match = rows.find((r) =>
          r.node.label.toLowerCase().startsWith(buffer.keys.toLowerCase())
        );
        if (match !== undefined) {
          scope.send({ type: "NODE.FOCUS", value: match.node.value });
        }
        return;
      }
      return;
  }
  event.preventDefault();
};

/** Rows whose rename ended by keyboard return DOM focus to the row:
 * Enter/Escape set the flag, settled consumes it. A blur submit (Tab or
 * click away) never sets it, so leaving the tree is not stolen back. */
const renameReturnByBridge = new WeakMap<IdFn, string>();

/**
 * A press in the row's indent gutter (the Item wrapper left of the
 * offset button) reaches no control: focus and select the row here.
 * Presses that started on the button, the rename input, or a checkbox
 * keep their own handlers and are left alone.
 */
const rowGutterClick = (
  scope: ScopeLike,
  row: VisibleRow,
  event: MouseEvent,
): void => {
  const target: unknown = event.target;
  const closest = (
    target as { closest?: (selector: string) => unknown } | null
  )?.closest;
  if (
    typeof closest === "function" &&
    closest.call(target, 'button, input, [data-part="checkbox"]')
  ) {
    return;
  }
  scope.send({ type: "NODE.FOCUS", value: row.node.value });
  rowClick(scope, row, event);
  // Re-focusing the already-focused row sends no focus change for
  // settled to chase, and the gutter press blurred the button: land
  // DOM focus back on its control directly.
  const control = scope
    .root()
    .querySelector(`[id="${scope.id("item", row.node.value)}"]`);
  if (control instanceof HTMLElement) control.focus();
};

const rowClick = (
  scope: ScopeLike,
  row: VisibleRow,
  event: MouseEvent,
): void => {
  const ctx = scope.context;
  // Capture BEFORE the send: the send is synchronous, so a post-send check
  // would already see the click's expandedValue and a lazy branch would
  // never load.
  const wasExpanded = ctx.expandedValue.includes(row.node.value);
  const branch = isBranchRow(row, isLoadChildren(scope.context.loadChildren));
  scope.send(
    branch
      ? {
        type: "BRANCH_NODE.CLICK",
        value: row.node.value,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
      }
      : {
        type: "NODE.CLICK",
        value: row.node.value,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
      },
  );
  if (branch && !wasExpanded) ensureChildren(scope, row.node.value);
};

export const def = {
  name: "tree",
  elementProps: {
    checkedValue: coerceAttrValue,
    expandOnClick: attrParsers.bool,
    expandedValue: coerceAttrValue,
    loadChildren: null,
    nodes: coerceAttrValue,
    rename: attrParsers.bool,
    selectedValue: coerceAttrValue,
    selectionMode: coerceAttrValue,
    typeahead: attrParsers.bool,
  },
  machine: (args: TreeArgs, authored) => treeViewMachine(args, authored),
  start: "idle",
  // Focus follows the machine: every focus move lands the DOM focus on
  // the newly focused row's control.
  settled: ({ before, after, focus, id }) => {
    if (
      after.context.focusedValue !== before.context.focusedValue &&
      after.context.focusedValue !== null
    ) {
      focus("item", after.context.focusedValue);
    }
    // A keyboard-ended rename returns focus to its row (the input is
    // about to hide under it); a blur-ended one leaves focus where the
    // user put it.
    const renameReturn = renameReturnByBridge.get(id);
    if (
      renameReturn !== undefined &&
      before.context.renamingValue === renameReturn &&
      after.context.renamingValue === null
    ) {
      renameReturnByBridge.delete(id);
      focus("item", renameReturn);
    }
    // The rename input takes focus when it appears; without this the
    // first keystrokes go to the row and Escape cannot cancel.
    if (
      after.context.renamingValue !== before.context.renamingValue &&
      after.context.renamingValue !== null
    ) {
      focus("rename", after.context.renamingValue);
    }
  },
  parts: {
    root: {
      attrs: (scope) => ({
        role: "tree",
        tabindex: -1,
        ...ariaLabelledBy(scope, { part: "label" }),
      }),
    },
    tree: {
      attrs: () => ({ role: "group" }),
    },
    label: {},
    valueText: {},
  },
  slots: {
    item: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      variants: (scope: SlotLike<VisibleRow>) => {
        const state = itemStateOf(scope, scope.slot);
        return {
          selected: state.selected,
          notSelected: !state.selected,
        };
      },
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        const state = itemStateOf(scope, row);
        return {
          role: "treeitem",
          ...optionRow({
            level: row.depth + 1,
            selected: state.selected,
          }),
          ...disclosureTrigger(scope, {
            expanded: state.branch ? state.expanded : undefined,
          }),
          ...stateAttrs(state),
          onClick: (event: MouseEvent): void =>
            rowGutterClick(scope, row, event),
        };
      },
    },
    branchControl: {
      id: "item",
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      variants: (scope: SlotLike<VisibleRow>) => {
        const state = itemStateOf(scope, scope.slot);
        return {
          focused: state.focused,
          selected: state.selected,
        };
      },
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        const state = itemStateOf(scope, row);
        const ctx = scope.context;
        const rows = rowsOf(ctx.nodes, ctx.expandedValue);
        const focusVisible = ctx.focusedValue !== null &&
          rows.some((candidate) => candidate.node.value === ctx.focusedValue);
        // Roving tabindex: the focused row is the tab stop; until a row
        // is focused (or the focused row is hidden), the first visible
        // row is, so the tree can be tabbed into at all.
        const tabbable = state.focused ||
          (!focusVisible && rows[0]?.node.value === row.node.value);
        return {
          id: scope.id("item", row.node.value),
          type: "button",
          tabindex: tabbable ? 0 : -1,
          ...ariaControls(
            scope,
            state.branch
              ? { part: "content", slot: row.node.value }
              : undefined,
          ),
          // The control's own box: the row's indent, and the width that
          // goes with it (0.875rem == 14px). The recipe names no var —
          // the bag carries the geometry.
          style: {
            width: `calc(100% - ${row.depth * INDENT_STEP_PX}px)`,
            marginInlineStart: `${row.depth * INDENT_STEP_REM}rem`,
          },
          ...stateAttrs(state),
          onClick: (event: MouseEvent): void => rowClick(scope, row, event),
          onDblclick: (): void => {
            if (scope.context.rename) {
              scope.send({ type: "NODE.RENAME", value: row.node.value });
            }
          },
          onKeydown: (event: KeyboardEvent): void =>
            rowKeydown(scope, row, event),
          onFocus: (): void =>
            scope.send({ type: "NODE.FOCUS", value: row.node.value }),
        };
      },
    },
    branchIndicator: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      variants: (scope: SlotLike<VisibleRow>) => {
        const state = itemStateOf(scope, scope.slot);
        return {
          branch: state.branch,
          leaf: !state.branch,
          expanded: state.expanded,
        };
      },
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        const state = itemStateOf(scope, row);
        return {
          ...ariaHidden(true),
          // `data-branch`, not `hidden`: the span carries `flex`, and an
          // author `display` beats the UA's `[hidden]` rule.
          "data-branch": state.branch ? "" : undefined,
          ...stateAttrs(state),
        };
      },
    },
    itemIcon: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      // One icon bag per kind, not one for the whole tree.
      attrs: (scope: SlotLike<VisibleRow>) => ({
        ...ariaHidden(true),
        "data-kind": iconKind(scope, scope.slot),
      }),
    },
    rail: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        return {
          // One column left of this row's own indent — the parent's
          // chevron column. Depth 0 has no parent to draw a rail for.
          ...ariaHidden(true),
          hidden: row.depth === 0,
          // The rail's own box, one column left of the row's indent,
          // nudged 1rem right so it runs under the parent row's chevron
          // (its inline padding plus half the indicator) instead of
          // hugging the parent button's edge. The recipe names no var —
          // the bag carries the geometry.
          style: {
            left: `${Math.max(0, row.depth - 1) * INDENT_STEP_REM + 1}rem`,
          },
        };
      },
    },
    branchText: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      attrs: () => ({}),
    },
    branchContent: {
      id: "content",
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        return {
          role: "group",
          hidden: !scope.context.expandedValue.includes(row.node.value),
        };
      },
    },
    checkbox: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        const state = itemStateOf(scope, row);
        const ctx = scope.context;
        return {
          role: "checkbox",
          tabindex: -1,
          ...optionRow({ checked: state.checked }),
          // The checked fact only: the row's own state (expanded, selected)
          // must not reach this element, or every expanded parent rendered
          // as a checked box.
          "data-checked": state.checked ? "" : undefined,
          "data-mode": ctx.selectionMode,
          hidden: ctx.selectionMode !== "multiple",
          onClick: (event: MouseEvent): void => {
            if (event.defaultPrevented) return;
            scope.send({ type: "CHECKED.TOGGLE", value: row.node.value });
          },
        };
      },
    },
    loading: {
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        return {
          hidden: scope.context.loadingStatus[row.node.value] !== "loading",
          ...ariaHidden(true),
        };
      },
    },
    renameInput: {
      id: "rename",
      indexes: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
      attrs: (scope: SlotLike<VisibleRow>) => {
        const row = scope.slot;
        const state = itemStateOf(scope, row);
        return {
          type: "text",
          value: row.node.label,
          hidden: !state.renaming,
          "aria-label": "Rename tree item",
          onKeydown: (event: KeyboardEvent): void => {
            if (event.key === "Escape") {
              renameReturnByBridge.set(scope.id, row.node.value);
              scope.send({ type: "RENAME.CANCEL" });
              event.preventDefault();
            } else if (event.key === "Enter") {
              renameReturnByBridge.set(scope.id, row.node.value);
              scope.send({
                type: "RENAME.SUBMIT",
                value: row.node.value,
                label: inputValue(event.target),
              });
              event.preventDefault();
            }
            event.stopPropagation();
          },
          onBlur: (event: FocusEvent): void => {
            renameReturnByBridge.delete(scope.id);
            scope.send({
              type: "RENAME.SUBMIT",
              value: row.node.value,
              label: inputValue(event.target),
            });
          },
        };
      },
    },
  },
  commands: {
    startRenaming: {
      event: ([value]: [value: string]) => ({ type: "NODE.RENAME", value }),
    },
  },
  readers: {
    focusedValue: { read: (context) => context.focusedValue },
    expandedValue: { read: (context) => [...context.expandedValue] },
    selectedValue: { read: (context) => [...context.selectedValue] },
    checkedValue: { read: (context) => [...context.checkedValue] },
    renamingValue: { read: (context) => context.renamingValue },
    loadingStatus: { read: (context) => ({ ...context.loadingStatus }) },
    nodes: { read: (context) => [...context.nodes] },
  },
  methods: {
    getVisibleRows: {
      call: (context: TreeContext) =>
        rowsOf(context.nodes, context.expandedValue),
    },
    isBranch: {
      call: (context: TreeContext, _state, [row]: [row: VisibleRow]) =>
        isBranchRow(row, isLoadChildren(context.loadChildren)),
    },
    getItemState: {
      call: (context: TreeContext, _state, [row]: [row: VisibleRow]) => {
        const ctx = context;
        return {
          expanded: ctx.expandedValue.includes(row.node.value),
          selected: ctx.selectedValue.includes(row.node.value),
          focused: ctx.focusedValue === row.node.value,
          checked: ctx.checkedValue.includes(row.node.value),
          loading: ctx.loadingStatus[row.node.value] === "loading",
          branch: isBranchRow(row, isLoadChildren(ctx.loadChildren)),
          renaming: ctx.renamingValue === row.node.value,
        };
      },
    },
  },
  events: {
    "expanded-change": {
      prop: "onExpandedChange",
      watch: (context) => [...context.expandedValue],
      detail: (watched: readonly unknown[]) => ({
        expandedValue: watched.filter((v): v is string =>
          typeof v === "string"
        ),
      }),
    },
    "selection-change": {
      prop: "onSelectionChange",
      watch: (context) => [...context.selectedValue],
      detail: (watched: readonly unknown[]) => ({
        selectedValue: watched.filter((v): v is string =>
          typeof v === "string"
        ),
      }),
    },
    "focus-change": {
      prop: "onFocusChange",
      watch: (context) => [context.focusedValue],
      detail: (watched: readonly unknown[]) => {
        const focused = watched[0];
        return { focusedValue: typeof focused === "string" ? focused : null };
      },
    },
    "checked-change": {
      prop: "onCheckedChange",
      watch: (context) => [...context.checkedValue],
      detail: (watched: readonly unknown[]) => ({
        checkedValue: watched.filter((v): v is string => typeof v === "string"),
      }),
    },
    "load-complete": {
      prop: "onLoadComplete",
      watch: (context) => [context.loadingStatus],
      detail: () => ({ value: "" }),
      select: (event) =>
        event.type === "NODE.LOAD_DONE" && typeof event["value"] === "string"
          ? { value: event["value"] }
          : null,
    },
  },
} satisfies ComponentDef<
  TreeContext,
  TreeEvents,
  Record<string, unknown>,
  TreeArgs,
  TreeState
>;

export type TreeApi = ApiOf<typeof def>;
/** Tree view for navigating and selecting hierarchical items. Includes root, tree, label, value text and item/branch/checkbox/loading slots. */
export const treeView = defineComponent(def);
