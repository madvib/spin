import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaDisabled,
  ariaHidden,
  ariaLabelledBy,
  ariaOwns,
  type ComponentDef,
  defineComponent,
  disclosureTrigger,
  isComposing,
  isRecord,
  listSurface,
  optionRow,
  type ViewFor,
  type SlotViewFor,
} from "../runtime/index.ts";
import { cascadeMachine } from "./cascade.fsm.ts";

export { cascadeMachine } from "./cascade.fsm.ts";
import {
  type CascadeArgs,
  type CascadeContext,
  type CascadeState,
  parseCollection as parseCollectionState,
  parsePath,
  startOpen,
} from "./cascade.state.ts";
import type { CascadeEvents } from "./cascade.events.ts";

/** A node of the host's tree: exactly what the JSON transport carries. */
export interface CascadeNode {
  readonly [key: string]: unknown;
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
  readonly children?: readonly CascadeNode[] | undefined;
}

/** One visible level: a parent's children, drilled in by the highlight. */
export interface CascadeLevel {
  readonly depth: number;
  /** The parent's path, `[]` for the root level. */
  readonly path: readonly string[];
  readonly key: string;
  readonly items: readonly CascadeItem[];
}

/** A row of one level. Structural data only — state is read from context. */
export interface CascadeItem {
  readonly [key: string]: unknown;
  readonly key: string;
  readonly path: readonly string[];
  readonly value: string;
  readonly label: string;
  readonly disabled: boolean;
  readonly hasChildren: boolean;
  readonly depth: number;
  readonly indexInLevel: number;
  readonly indexPath: readonly number[];
}

/** Zag's `getItemState`: the derived row state the parts key on. */
export interface CascadeItemState {
  readonly value: readonly string[];
  readonly disabled: boolean;
  readonly highlighted: boolean;
  readonly selected: boolean;
  readonly hasChildren: boolean;
  readonly depth: number;
  readonly highlightedChild: string | undefined;
  readonly highlightedIndex: number | undefined;
}

export interface CascadeValueTextRow {
  readonly value: string;
}

export interface CascadeOpenChange {
  readonly open: boolean;
  readonly value: readonly string[][];
}

export interface CascadeValueChange {
  readonly value: readonly string[][];
  readonly items: readonly (readonly CascadeNode[])[];
}

export interface CascadeHighlightChange {
  readonly highlightedValue: readonly string[];
  readonly highlightedItems: readonly CascadeNode[];
}

/** The host hooks the dismissal reflex reports through. */
export interface CascadeOutsideDetails {
  readonly focusable: boolean;
  readonly contextmenu: boolean;
  readonly originalEvent: PointerEvent | FocusEvent;
}

export interface CascadeScrollDetails {
  readonly index: number;
  readonly immediate?: boolean;
  readonly depth: number;
}

export type CascadeFormatValue = (
  items: readonly (readonly CascadeNode[])[],
) => string;

/** Path segments join with a comma in ids. */
const SEP = ",";

const pathKey = (path: readonly string[]): string => path.join(SEP);

/** Host trees cross as JSON text; parsed and validated once in state. */
export const parseCollection = parseCollectionState;


const nodeAtPath = (
  collection: readonly CascadeNode[],
  path: readonly string[],
): CascadeNode | undefined => {
  let nodes = collection;
  let found: CascadeNode | undefined;
  for (const segment of path) {
    found = nodes.find((node) => node.value === segment);
    if (found === undefined) return undefined;
    nodes = found.children ?? [];
  }
  return found;
};

/** The nodes along a path, one per level. */
const itemsAlongPath = (
  collection: readonly CascadeNode[],
  path: readonly string[],
): readonly CascadeNode[] => {
  const chain: CascadeNode[] = [];
  let nodes = collection;
  for (const segment of path) {
    const node = nodes.find((candidate) => candidate.value === segment);
    if (node === undefined) break;
    chain.push(node);
    nodes = node.children ?? [];
  }
  return chain;
};

const hashValue = (value: readonly string[][]): string =>
  value.map((path) => path.join(SEP)).join(", ");

const itemAt = <T>(list: readonly T[], index: number): T | undefined =>
  index >= 0 && index < list.length ? list[index] : undefined;

const samePath = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i]);

type ScopeLike = ViewFor<CascadeContext, CascadeEvents, CascadeState>;
type SlotLike<R> = SlotViewFor<R, CascadeContext, CascadeEvents, CascadeState>;


/** Visible levels: the highlighted path's child lists, memoized. */
const levelsCache = new WeakMap<
  readonly CascadeNode[],
  Map<string, readonly CascadeLevel[]>
>();
const levelsOf = (
  collection: readonly CascadeNode[],
  highlighted: readonly string[],
): readonly CascadeLevel[] => {
  const key = pathKey(highlighted);
  let byKey = levelsCache.get(collection);
  if (byKey === undefined) {
    byKey = new Map();
    levelsCache.set(collection, byKey);
  }
  const hit = byKey.get(key);
  if (hit !== undefined) return hit;
  const levels: CascadeLevel[] = [];
  const indexPath: number[] = [];
  let nodes = collection;
  let path: string[] = [];
  for (let depth = 0; nodes.length > 0; depth++) {
    const items: CascadeItem[] = nodes.map((node, index) => {
      const itemPath = [...path, node.value];
      const item: Record<string, unknown> = {
        ...node,
        key: pathKey(itemPath),
        path: itemPath,
        value: node.value,
        label: node.label,
        disabled: node.disabled === true,
        hasChildren: (node.children?.length ?? 0) > 0,
        depth,
        indexInLevel: index,
        indexPath: [...indexPath, index],
      };
      Reflect.deleteProperty(item, "children");
      return item as CascadeItem;
    });
    levels.push({
      depth,
      path,
      key: depth === 0 ? "root" : pathKey(path),
      items,
    });
    const segment = highlighted[depth];
    if (segment === undefined) break;
    const at = nodes.findIndex((node) => node.value === segment);
    const node = itemAt(nodes, at);
    const children = node?.children;
    if (node === undefined || children === undefined || children.length === 0) {
      break;
    }
    indexPath.push(at);
    path = [...path, node.value];
    nodes = children;
  }
  byKey.set(key, levels);
  return levels;
};

const itemByPath = (
  collection: readonly CascadeNode[],
  highlighted: readonly string[],
  path: readonly string[],
): CascadeItem | undefined => {
  for (const level of levelsOf(collection, highlighted)) {
    const found = level.items.find((item) => samePath(item.path, path));
    if (found !== undefined) return found;
  }
  return undefined;
};

const itemStateFrom = (
  ctx: CascadeContext,
  item: CascadeItem,
): CascadeItemState => {
  const highlight = ctx.highlightedValue;
  const selected = ctx.value.some((path) => samePath(path, item.path));
  // An ancestor of the highlighted node is highlighted too: that keeps its level open.
  const highlighted = item.path.every((segment, index) =>
    segment === highlight[index]
  );
  const children = nodeAtPath(ctx.collection, item.path)?.children ?? [];
  const childSegment = highlighted ? highlight[item.depth + 1] : undefined;
  const highlightedIndex = childSegment === undefined
    ? undefined
    : children.findIndex((child) => child.value === childSegment);
  return {
    value: item.path,
    disabled: item.disabled,
    highlighted,
    selected,
    hasChildren: item.hasChildren,
    depth: item.depth,
    highlightedChild: childSegment,
    highlightedIndex: highlightedIndex === undefined || highlightedIndex < 0
      ? undefined
      : highlightedIndex,
  };
};

const itemStateOf = (scope: ScopeLike, item: CascadeItem): CascadeItemState =>
  itemStateFrom(scope.context, item);

/** Row handlers cached per item per bridge; scope reads stay live through proxies. */
type ItemHandlerSet = {
  readonly onClick: () => void;
  readonly onPointerMove: (event: PointerEvent) => void;
  readonly onDoubleClick: () => void;
};
const itemHandlersByBridge = new WeakMap<
  object,
  WeakMap<CascadeItem, ItemHandlerSet>
>();
const itemHandlers = (scope: ScopeLike, item: CascadeItem): ItemHandlerSet => {
  let byItem = itemHandlersByBridge.get(scope.send);
  if (byItem === undefined) {
    byItem = new WeakMap();
    itemHandlersByBridge.set(scope.send, byItem);
  }
  const hit = byItem.get(item);
  if (hit !== undefined) return hit;
  const made: ItemHandlerSet = {
    onClick: (): void => {
      if (item.disabled || !isInteractive(scope)) return;
      scope.send({
        type: "ITEM_CLICK",
        value: [...item.path],
        hasChildren: item.hasChildren,
      });
    },
    onPointerMove: (event: PointerEvent): void => {
      if (
        !isInteractive(scope) || item.disabled || event.pointerType !== "mouse"
      ) return;
      scope.send({
        type: "ITEM_POINTER_ENTER",
        value: [...item.path],
        hasChildren: item.hasChildren,
      });
    },
    // Zag's ITEM.CLICK handler: a double click closes outright.
    onDoubleClick: (): void => {
      if (item.disabled || !isInteractive(scope)) return;
      scope.send({ type: "CLOSE" });
    },
  };
  byItem.set(item, made);
  return made;
};

/** Capability-checked: a host stub without `closest` reads as enabled. */
const fieldsetDisabled = (root: () => Element): boolean => {
  try {
    const host = root();
    if (typeof host.closest !== "function") return false;
    const fieldset = host.closest("fieldset");
    return fieldset !== null && fieldset.hasAttribute("disabled");
  } catch {
    return false;
  }
};

const disabledOf = (scope: ScopeLike): boolean =>
  scope.context.disabled || fieldsetDisabled(scope.root);

const isInteractive = (scope: ScopeLike): boolean =>
  !(disabledOf(scope) || scope.context.readOnly);

const highlightPath = (scope: ScopeLike, path: readonly string[]): void => {
  scope.send({ type: "HIGHLIGHTED_VALUE_SET", value: [...path] });
};

/** The rows of the level holding `path`: its parent's children. */
const siblingsOf = (
  scope: ScopeLike,
  path: readonly string[],
): readonly CascadeItem[] => {
  const level = levelsOf(
    scope.context.collection,
    scope.context.highlightedValue,
  )
    .find((candidate) => samePath(candidate.path, path.slice(0, -1)));
  return level === undefined ? [] : level.items;
};

const edgeItem = (
  items: readonly CascadeItem[],
  edge: "first" | "last",
): CascadeItem | undefined =>
  edge === "first"
    ? items.find((item) => !item.disabled)
    : [...items].reverse().find((item) => !item.disabled);

const rootEdge = (
  scope: ScopeLike,
  edge: "first" | "last",
): CascadeItem | undefined => {
  const level = levelsOf(
    scope.context.collection,
    scope.context.highlightedValue,
  )
    .find((candidate) => candidate.depth === 0);
  return edgeItem(level === undefined ? [] : level.items, edge);
};

const levelEdge = (
  scope: ScopeLike,
  edge: "first" | "last",
): CascadeItem | undefined =>
  edgeItem(siblingsOf(scope, scope.context.highlightedValue), edge);

const moveHighlight = (scope: ScopeLike, delta: number): void => {
  const items = siblingsOf(scope, scope.context.highlightedValue);
  const at = items.findIndex((item) =>
    samePath(item.path, scope.context.highlightedValue)
  );
  // No current row: an edge is picked regardless of loopFocus.
  if (at === -1) {
    const end = edgeItem(items, delta > 0 ? "first" : "last");
    if (end !== undefined) highlightPath(scope, end.path);
    return;
  }
  const loop = scope.context.loopFocus;
  let index = at;
  for (let count = 0; count < items.length; count++) {
    index += delta > 0 ? 1 : -1;
    if (index < 0 || index >= items.length) {
      if (!loop) return;
      index = index < 0 ? items.length - 1 : 0;
    }
    const item = itemAt(items, index);
    if (item !== undefined && !item.disabled) {
      highlightPath(scope, item.path);
      return;
    }
  }
};

const enterChild = (scope: ScopeLike): void => {
  const path = scope.context.highlightedValue;
  const children = nodeAtPath(scope.context.collection, path)?.children ?? [];
  if (path.length === 0 || children.length === 0) return;
  const child = children.find((node) => node.disabled !== true);
  if (child !== undefined) highlightPath(scope, [...path, child.value]);
};

/** Leaving at the root level closes with focus back on the trigger. */
const leaveChild = (scope: ScopeLike): void => {
  const path = scope.context.highlightedValue;
  if (path.length <= 1) {
    scope.send({ type: "CLOSE", restoreFocus: true });
    return;
  }
  highlightPath(scope, path.slice(0, -1));
};

const selectHighlighted = (scope: ScopeLike): void => {
  const path = scope.context.highlightedValue;
  const item = itemByPath(scope.context.collection, path, path);
  if (item === undefined) return;
  if (!scope.context.allowParentSelection && item.hasChildren) return;
  scope.send({
    type: "ITEM_CLICK",
    value: [...path],
    hasChildren: item.hasChildren,
  });
};

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const isExcludedTarget = (
  scope: ScopeLike,
  target: EventTarget | null,
): boolean => {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return false;
  }
  const host = scope.root();
  if (!host.contains(target)) return false;
  const triggerId = scope.id("trigger");
  const clearTriggerId = scope.id("clearTrigger");
  for (
    let node: Element | null = target;
    node !== null && node !== host;
    node = node.parentElement
  ) {
    if (node.id === triggerId || node.id === clearTriggerId) return true;
  }
  return false;
};

const focusableTarget = (target: unknown): boolean => {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return false;
  }
  try {
    return target.matches(FOCUSABLE);
  } catch {
    return false;
  }
};

/** Host callbacks cross as `unknown`; only functions are invoked. */
const callIfFn = <A>(fn: unknown, arg: A): void => {
  if (typeof fn === "function") (fn as (value: A) => void)(arg);
};


const reportOutside = (
  scope: ScopeLike,
  kind: "pointer" | "focus",
  event: PointerEvent | FocusEvent,
  contextmenu: boolean,
): void => {
  const focusable = focusableTarget(event.target);
  if (kind === "pointer") {
    callIfFn(scope.context.onPointerDownOutside, event);
  } else {
    callIfFn(scope.context.onFocusOutside, event);
  }
  callIfFn(scope.context.onInteractOutside, {
    focusable,
    contextmenu,
    originalEvent: event,
  });
};

const onTriggerKeydown = (scope: ScopeLike, event: KeyboardEvent): void => {
  if (event.defaultPrevented || isComposing(event) || !isInteractive(scope)) {
    return;
  }
  const forward = scope.context.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = scope.context.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  const openWithEdge = (end: "first" | "last"): void => {
    const target = rootEdge(scope, end);
    scope.send({
      type: "TRIGGER_OPEN",
      highlight: target === undefined ? [] : [...target.path],
    });
  };
  const openPlain = (): void => {
    scope.send({ type: "TRIGGER_OPEN", highlight: [] });
  };
  switch (event.key) {
    case "ArrowUp":
      openWithEdge("last");
      break;
    case "ArrowDown":
      if (event.altKey) openPlain();
      else openWithEdge("first");
      break;
    case "Enter":
    case " ":
      openWithEdge("first");
      break;
    case back:
      openPlain();
      break;
    case forward:
      openWithEdge("first");
      break;
    default:
      return;
  }
  event.preventDefault();
};

const onContentKeydown = (scope: ScopeLike, event: KeyboardEvent): void => {
  if (event.defaultPrevented || isComposing(event) || !isInteractive(scope)) {
    return;
  }
  const forward = scope.context.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = scope.context.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  switch (event.key) {
    case "Tab":
      // Content is the only tabbable element inside itself: Tab holds focus.
      event.preventDefault();
      return;
    case "ArrowDown":
      moveHighlight(scope, 1);
      break;
    case "ArrowUp":
      moveHighlight(scope, -1);
      break;
    case forward:
      enterChild(scope);
      break;
    case back:
      leaveChild(scope);
      break;
    case "Home": {
      const end = levelEdge(scope, "first");
      if (end !== undefined) highlightPath(scope, end.path);
      break;
    }
    case "End": {
      const end = levelEdge(scope, "last");
      if (end !== undefined) highlightPath(scope, end.path);
      break;
    }
    case "Enter":
    case " ":
      selectHighlighted(scope);
      break;
    default:
      return;
  }
  event.preventDefault();
};

const onContentFocusOut = (scope: ScopeLike, event: FocusEvent): void => {
  if (scope.state !== "open") return;
  const next = event.relatedTarget;
  if (
    typeof Element !== "undefined" && next instanceof Element &&
    scope.root().contains(next)
  ) return;
  reportOutside(scope, "focus", event, false);
  scope.send({ type: "CLOSE", restoreFocus: false });
};

/** The readout text: labels along each path, one selection per entry. */
const textFor = (context: CascadeContext): string => {
  const chains = context.value.map((path) =>
    itemsAlongPath(context.collection, path)
  );
  const custom: unknown = context.formatValue;
  if (isFormatFn(custom)) {
    const out: unknown = custom(chains);
    return typeof out === "string" ? out : "";
  }
  if (context.multiple) {
    return chains.map((chain) => chain[chain.length - 1]?.label ?? "").join(
      ", ",
    );
  }
  return chains.map((chain) => chain.map((node) => node.label).join(" / "))
    .join(", ");
};


/** Host formatters cannot cross the scope channel as functions; shape is checked at the call. */
type HostFormatFn = (items: readonly (readonly CascadeNode[])[]) => unknown;

const isFormatFn = (value: unknown): value is HostFormatFn =>
  typeof value === "function";

const levelOf = (arg: unknown): CascadeLevel => {
  if (!isRecord(arg)) return { depth: 0, path: [], key: "root", items: [] };
  const items: unknown = arg["items"];
  const depth: unknown = arg["depth"];
  const path: unknown = arg["path"];
  return {
    depth: typeof depth === "number" ? depth : 0,
    path: Array.isArray(path) &&
        path.every((p): p is string => typeof p === "string")
      ? path
      : [],
    key: typeof arg["key"] === "string" ? arg["key"] : "root",
    items: Array.isArray(items) ? items.filter(isCascadeItem) : [],
  };
};

const isCascadeItem = (value: unknown): value is CascadeItem => {
  if (!isRecord(value)) return false;
  return typeof value["value"] === "string" && Array.isArray(value["path"]);
};


/** A host scroll callback supplies the how; the reflex owns the when. */
const scrollParam = (
  scope: ScopeLike,
): { readonly activeId: () => string; readonly reveal?: () => void } => {
  const activeId = (): string => {
    const highlighted = scope.context.highlightedValue;
    return highlighted.length === 0
      ? ""
      : scope.id("item", pathKey(highlighted));
  };
  const custom = scope.context.scrollToIndexFn;
  if (typeof custom !== "function") return { activeId };
  return {
    activeId,
    reveal: (): void => {
      const path = scope.context.highlightedValue;
      const level = levelsOf(scope.context.collection, path)
        .find((candidate) => samePath(candidate.path, path.slice(0, -1)));
      const at = level === undefined
        ? -1
        : level.items.findIndex((item) => samePath(item.path, path));
      callIfFn(custom, {
        index: at < 0 ? 0 : at,
        immediate: true,
        depth: level === undefined ? 0 : level.depth,
      });
    },
  };
};

export const def = {
  name: "cascade",
  elementProps: {
    allowParentSelection: attrParsers.bool,
    closeOnSelect: attrParsers.bool,
    collection: coerceAttrValue,
    defaultHighlightTrigger: coerceAttrValue,
    defaultOpen: attrParsers.bool,
    dir: coerceAttrValue,
    disabled: attrParsers.bool,
    form: coerceAttrValue,
    formatValue: null,
    highlightTrigger: coerceAttrValue,
    highlightedValue: coerceAttrValue,
    invalid: attrParsers.bool,
    loopFocus: attrParsers.bool,
    multiple: attrParsers.bool,
    name: coerceAttrValue,
    onFocusOutside: null,
    onInteractOutside: null,
    onPointerDownOutside: null,
    open: attrParsers.bool,
    placement: coerceAttrValue,
    readOnly: attrParsers.bool,
    required: attrParsers.bool,
    scrollToIndexFn: null,
    value: coerceAttrValue,
  },
  machine: (args: CascadeArgs, authored: (name: string) => boolean) =>
    cascadeMachine(args, authored),
  settled: ({ event, before, after, focus }: {
    readonly event: { readonly type: string } & Record<string, unknown>;
    readonly before: {
      readonly context: CascadeContext;
      readonly state: CascadeState;
    };
    readonly after: {
      readonly context: CascadeContext;
      readonly state: CascadeState;
    };
    readonly focus: (part: string, slot?: unknown) => void;
  }) => {
    if (after.state === "open" && before.state !== "open") focus("content");
    if (event.type === "CLOSE" && event.restoreFocus === true) focus("trigger");
    if (event.type === "CLEAR_TRIGGER_CLICK") focus("trigger");
    if (
      event.type === "ITEM_CLICK" && before.state === "open" &&
      after.state !== "open"
    ) focus("trigger");
  },
  start: (raw) => (startOpen(raw) ? "open" : "idle"),
  reconcile: ({ context, parsed, authored, send, state }) => {
    // Authored `open` is host-owned: the machine follows the prop.
    if (authored("open")) {
      const outer = parsed["open"] === true;
      const open = state === "open";
      if (open !== outer) {
        send(
          outer ? { type: "CONTROLLED_OPEN" } : { type: "CONTROLLED_CLOSE" },
        );
        return true;
      }
    }
    let moved = false;
    const nextCollection = parseCollectionState(parsed["collection"]);
    if (nextCollection !== context.collection) {
      context.collection = nextCollection;
      moved = true;
    }
    const invalid = parsed["invalid"] === true;
    if (context.invalid !== invalid) {
      context.invalid = invalid;
      moved = true;
    }
    // Host callbacks ride the element, not the authored channel: sync whenever present.
    for (
      const name of [
        "onFocusOutside",
        "onInteractOutside",
        "onPointerDownOutside",
        "scrollToIndexFn",
        "formatValue",
      ] as const
    ) {
      const next = parsed[name];
      if (
        next !== undefined &&
        (context as unknown as Record<string, unknown>)[name] !== next
      ) {
        (context as unknown as Record<string, unknown>)[name] = next;
        moved = true;
      }
    }
    return moved;
  },
  parts: {
    root: {
      attrs: (scope: ScopeLike) => ({
        dir: scope.context.dir,
        "data-state": scope.state === "open" ? "open" : "closed",
        "data-invalid": scope.attr(scope.context.invalid),
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    label: {
      variants: (scope: ScopeLike) => ({
        disabled: disabledOf(scope),
      }),
      attrs: (scope: ScopeLike) => ({
        dir: scope.context.dir,
        htmlFor: scope.id("hiddenInput"),
        onClick: (event: MouseEvent): void => {
          if (event.defaultPrevented || !isInteractive(scope)) return;
          scope.send({ type: "TRIGGER_FOCUS" });
        },
        "data-state": scope.state === "open" ? "open" : "closed",
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    control: {
      attrs: (scope: ScopeLike) => ({
        dir: scope.context.dir,
        "data-state": scope.state === "open" ? "open" : "closed",
        "data-focus": scope.attr(scope.state === "focused"),
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    trigger: {
      variants: (scope: ScopeLike) => ({
        open: scope.state === "open",
        closed: scope.state !== "open",
        focused: scope.state === "focused",
        disabled: disabledOf(scope),
      }),
      attrs: (scope: ScopeLike) => ({
        type: "button",
        role: "combobox",
        dir: scope.context.dir,
        "data-focus": scope.attr(scope.state === "focused"),
        ...disclosureTrigger(scope, {
          expanded: scope.state === "open",
          hasPopup: "listbox",
          controls: { part: "content" },
        }),
        ...ariaLabelledBy(scope, { part: "label" }),
        disabled: disabledOf(scope),
        onClick: (event: MouseEvent): void => {
          if (event.defaultPrevented || !isInteractive(scope)) return;
          scope.send({ type: "TRIGGER_CLICK" });
        },
        onFocus: (): void => scope.send({ type: "TRIGGER_FOCUS" }),
        onBlur: (): void => scope.send({ type: "TRIGGER_BLUR" }),
        onKeydown: (event: KeyboardEvent): void =>
          onTriggerKeydown(scope, event),
        "data-state": scope.state === "open" ? "open" : "closed",
        "data-placement": scope.context.placement,
        "data-placeholder-shown": scope.attr(scope.context.value.length === 0),
        "data-readonly": scope.attr(scope.context.readOnly),
        "data-invalid": scope.attr(scope.context.invalid),
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    indicator: {
      variants: (scope: ScopeLike) => ({
        open: scope.state === "open",
        closed: scope.state !== "open",
      }),
      attrs: (scope: ScopeLike) => ({
        dir: scope.context.dir,
        ...ariaHidden(true),
        "data-state": scope.state === "open" ? "open" : "closed",
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    valueText: {
      id: "value-text",
      attrs: (scope: ScopeLike) => ({
        dir: scope.context.dir,
        "data-state": scope.state === "open" ? "open" : "closed",
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    clearTrigger: {
      id: "clear-trigger",
      attrs: (scope: ScopeLike) => ({
        type: "button",
        dir: scope.context.dir,
        "aria-label": "Clear value",
        hidden: scope.context.value.length === 0,
        disabled: disabledOf(scope),
        onClick: (event: MouseEvent): void => {
          if (event.defaultPrevented) return;
          scope.send({ type: "CLEAR_TRIGGER_CLICK" });
        },
        "data-state": scope.state === "open" ? "open" : "closed",
        ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
      }),
    },
    positioner: {
      // Geometry is a measurement: rebuilt per read so width tracks the trigger.
      variants: (scope: ScopeLike) => ({
        open: scope.state === "open",
        closed: scope.state !== "open",
      }),
      attrs: (scope: ScopeLike) => {
        const rect = scope.measure("trigger");
        return {
          dir: scope.context.dir,
          "data-placement": scope.context.placement,
          "data-side": scope.context.placement.split("-")[0] ?? "bottom",
          style: {
            minWidth: rect === null ? "100%" : `${rect.width}px`,
          },
          "data-state": scope.state === "open" ? "open" : "closed",
          ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
        };
      },
    },
    content: {
      attrs: (scope) => {
        const highlighted = scope.context.highlightedValue;
        return {
          role: "listbox",
          dir: scope.context.dir,
          ...listSurface(scope, {
            labelledBy: { part: "label" },
            activeDescendant: highlighted.length === 0
              ? undefined
              : { part: "item", slot: pathKey(highlighted) },
            multiSelectable: scope.context.multiple,
            required: scope.context.required,
            readOnly: scope.context.readOnly,
          }),
          "data-activedescendant": highlighted.length === 0
            ? undefined
            : scope.id("item", pathKey(highlighted)),
          hidden: scope.state !== "open",
          tabIndex: 0,
          onKeydown: (event: KeyboardEvent): void =>
            onContentKeydown(scope, event),
          onFocusOut: (event: FocusEvent): void =>
            onContentFocusOut(scope, event),
          "use:dismissable": {
            onOutside: (event: PointerEvent): void => {
              // Trigger/clear presses are toggles, not dismissals.
              if (isExcludedTarget(scope, event.target)) return;
              reportOutside(scope, "pointer", event, event.button === 2);
              scope.send({
                type: "CLOSE",
                restoreFocus: !(
                  focusableTarget(event.target) || event.button === 2
                ),
              });
            },
            onEscape: (): void =>
              scope.send({ type: "CLOSE", restoreFocus: true }),
          },
          "use:scroll-into-view": scrollParam(scope),
          "data-state": scope.state === "open" ? "open" : "closed",
          ...(disabledOf(scope) ? { "data-disabled": "" } : {}),
        };
      },
    },
    hiddenInput: {
      id: "hidden-input",
      attrs: (scope: ScopeLike) => ({
        ...(typeof scope.context.name === "string" &&
            scope.context.name.length > 0
          ? { name: scope.context.name }
          : {}),
        ...(typeof scope.context.form === "string" &&
            scope.context.form.length > 0
          ? { form: scope.context.form }
          : {}),
        disabled: disabledOf(scope),
        required: scope.context.required,
        readOnly: scope.context.readOnly,
        hidden: true,
        ...ariaHidden(true),
        ...ariaLabelledBy(scope, { part: "label" }),
        value: hashValue(scope.context.value),
      }),
    },
  },
  slots: {
    list: {
      indexes: (context: CascadeContext) =>
        levelsOf(context.collection, context.highlightedValue),
      attrs: (scope: SlotLike<CascadeLevel>) => {
        const level = scope.slot;
        return {
          id: scope.id("list", pathKey(level.path)),
          dir: scope.context.dir,
          role: "group",
          "data-depth": level.depth,
          ...optionRow({ level: level.depth }),
        };
      },
    },
    item: {
      indexes: (context: CascadeContext) =>
        levelsOf(context.collection, context.highlightedValue)
          .flatMap((level) => level.items),
      attrs: (scope: SlotLike<CascadeItem>) => {
        const item = scope.slot;
        const state = itemStateOf(scope, item);
        return {
          id: scope.id("item", pathKey(item.path)),
          role: "treeitem",
          dir: scope.context.dir,
          ...disclosureTrigger(scope, {
            expanded: item.hasChildren ? state.highlighted : false,
            hasPopup: item.hasChildren ? "menu" : undefined,
            controls: item.hasChildren
              ? { part: "list", slot: pathKey(item.path) }
              : undefined,
          }),
          ...ariaOwns(
            scope,
            item.hasChildren
              ? { part: "list", slot: pathKey(item.path) }
              : undefined,
          ),
          ...ariaDisabled(item.disabled),
          "data-value": pathKey(item.path),
          "data-disabled": item.disabled ? "" : undefined,
          "data-highlighted": state.highlighted ? "" : undefined,
          "data-selected": state.selected ? "" : undefined,
          "data-depth": item.depth,
          "data-type": item.hasChildren ? "branch" : "leaf",
          ...itemHandlers(scope, item),
        };
      },
    },
    itemText: {
      indexes: (context: CascadeContext) =>
        levelsOf(context.collection, context.highlightedValue)
          .flatMap((level) => level.items),
      attrs: (scope: SlotLike<CascadeItem>) => {
        const item = scope.slot;
        const state = itemStateOf(scope, item);
        return {
          dir: scope.context.dir,
          "data-value": item.value,
          "data-highlighted": state.highlighted ? "" : undefined,
          "data-selected": state.selected ? "" : undefined,
          "data-disabled": item.disabled ? "" : undefined,
        };
      },
    },
    itemIndicator: {
      indexes: (context: CascadeContext) =>
        levelsOf(context.collection, context.highlightedValue)
          .flatMap((level) => level.items),
      attrs: (scope: SlotLike<CascadeItem>) => {
        const item = scope.slot;
        const state = itemStateOf(scope, item);
        return {
          ...ariaHidden(true),
          hidden: !state.selected,
          "data-value": item.value,
          "data-highlighted": state.highlighted ? "" : undefined,
          "data-type": state.hasChildren ? "branch" : "leaf",
          "data-selected": state.selected ? "" : undefined,
        };
      },
    },
  },
  commands: {
    focus: { view: ({ focus }) => focus("trigger") },
    setOpen: {
      event: (args) => ({ type: args[0] === true ? "OPEN" : "CLOSE" }),
    },
    setHighlightValue: {
      event: (args) => ({
        type: "HIGHLIGHTED_VALUE_SET",
        value: [...parsePath(args[0])],
      }),
    },
    clearHighlightValue: { event: () => ({ type: "HIGHLIGHTED_VALUE_CLEAR" }) },
    setValue: {
      event: ([value]: [value: readonly string[][]]) => ({
        type: "VALUE_SET" as const,
        value: value.map((path) => [...path]),
      }),
    },
    selectValue: {
      event: (args, context: CascadeContext) => {
        const value = [...parsePath(args[0])];
        return {
          type: "ITEM_SELECT",
          value,
          hasChildren: context.value.some((path) => samePath(path, value)),
        };
      },
    },
    clearValue: {
      event: (args) =>
        args[0] === undefined
          ? ({ type: "VALUE_CLEAR" })
          : ({ type: "ITEM_CLEAR", value: [...parsePath(args[0])] }),
    },
  },
  readers: {
    open: { read: (_context, state) => state === "open" },
    focused: { read: (_context, state) => state === "focused" },
    multiple: { read: (context) => context.multiple },
    disabled: {
      view: true,
      read: (context, _state, _props, root) =>
        context.disabled || (root !== undefined && fieldsetDisabled(root)),
    },
    value: { read: (context) => context.value.map((path) => [...path]) },
    highlightedValue: { read: (context) => [...context.highlightedValue] },
    hasSelectedItems: { read: (context) => context.value.length > 0 },
    empty: { read: (context) => context.value.length === 0 },
    levels: {
      read: (context) =>
        levelsOf(context.collection, context.highlightedValue),
    },
  },
  methods: {
    getLevels: {
      call: (context: CascadeContext): readonly CascadeLevel[] =>
        levelsOf(context.collection, context.highlightedValue),
    },
    getItems: {
      call: (
        _context: CascadeContext,
        _state: CascadeState,
        [level]: [level: CascadeLevel],
      ): readonly CascadeItem[] => levelOf(level).items,
    },
    getItemState: {
      call: (
        context: CascadeContext,
        _state,
        [item]: [item: CascadeItem],
      ): CascadeItemState =>
        itemStateFrom(
          context,
          isCascadeItem(item)
            ? item
            : {
              key: "",
              path: [],
              value: "",
              label: "",
              disabled: false,
              hasChildren: false,
              depth: 0,
              indexInLevel: 0,
              indexPath: [],
            },
        ),
    },
    getValueText: {
      call: (context: CascadeContext, _state, _args, _props): string =>
        textFor(context),
    },
    getValueTextRows: {
      call: (
        context: CascadeContext,
        _state,
        _args,
        _props,
      ): readonly CascadeValueTextRow[] => [{ value: textFor(context) }],
    },
  },
  events: {
    "open-change": {
      prop: "onOpenChange",
      watch: (_context, state) => [state === "open"],
      detail: (watched, _event, _props, context: CascadeContext) => ({
        open: watched[0] === true,
        value: context.value.map((path) => [...path]),
      }),
    },
    "value-change": {
      prop: "onValueChange",
      watch: (context: CascadeContext) =>
        context.value.map((path) => pathKey(path)),
      detail: (
        watched: readonly unknown[],
        _event,
        _props,
        context: CascadeContext,
      ) => {
        const keys = watched.filter((key): key is string =>
          typeof key === "string"
        );
        const collection = context.collection;
        return {
          value: keys.map((key) => key.split(SEP)),
          items: keys.map((key) => itemsAlongPath(collection, key.split(SEP))),
        };
      },
    },
    "highlight-change": {
      prop: "onHighlightChange",
      watch: (context: CascadeContext) => [pathKey(context.highlightedValue)],
      detail: (
        watched: readonly unknown[],
        _event,
        _props,
        context: CascadeContext,
      ) => {
        const key = watched[0];
        const path = typeof key === "string" && key.length > 0
          ? key.split(SEP)
          : [];
        const collection = context.collection;
        return {
          highlightedValue: [...path],
          highlightedItems: itemsAlongPath(collection, path),
        };
      },
    },
  },
} satisfies ComponentDef<
  CascadeContext,
  CascadeEvents,
  Record<string, unknown>,
  CascadeArgs,
  CascadeState
>;

export type CascadeApi = ApiOf<typeof def>;
/** Cascade select for choosing values across hierarchical levels. Includes root, label, control, trigger, positioner, content and list/item slots. */
export const cascade = defineComponent(def);
