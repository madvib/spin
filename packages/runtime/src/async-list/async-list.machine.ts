import {
  coerceAttrValue,
  type ApiOf,
  ariaBusy,
  ariaHidden,
  ariaPressed,
  type ComponentDef,
  dataAttr,
  defineComponent,
  isRecord,
  type ViewFor,
  type SlotViewFor,
} from "../runtime/index.ts";
import { asyncListMachine } from "./async-list.fsm.ts";

export { asyncListMachine } from "./async-list.fsm.ts";
import type {
  AsyncListArgs,
  AsyncListContext,
  AsyncListState,
  LoadDetails,
  LoadFn,
  LoadResult,
  SortDescriptor,
  SortDetails,
  SortFn,
  SortResult,
} from "./async-list.state.ts";
import type { AsyncListEvents } from "./async-list.events.ts";
import { isSortDescriptor, itemsOf } from "./async-list.state.ts";
export type {
  LoadDetails,
  LoadFn,
  LoadResult,
  SortDetails,
  SortFn,
  SortResult,
};
/** Fetch lives here: a sequence number makes stale resolutions no-ops; the abort controller stops superseded fetches. */

export interface AsyncListRow {
  readonly value: string;
  readonly label: string;
  readonly index: number;
}

/** A sort trigger. */
export interface SortTrigger {
  readonly column: string;
  readonly direction: SortDescriptor["direction"];
}

export interface AsyncListSuccess {
  readonly items: readonly unknown[];
}

export interface AsyncListFailure {
  readonly error: unknown;
}


/** Host functions ride the prop channel untyped; declared, read live, checked before call. */
const isLoadFn = (value: unknown): value is LoadFn =>
  typeof value === "function";

const isSortFn = (value: unknown): value is SortFn =>
  typeof value === "function";

const filterTextOf = (
  event: { readonly type: string } & Record<string, unknown>,
): string => {
  const text: unknown = event["filterText"];
  return typeof text === "string" ? text : "";
};

const descriptorOf = (
  event: { readonly type: string } & Record<string, unknown>,
): SortDescriptor | undefined => {
  const descriptor: unknown = event["sortDescriptor"];
  return isSortDescriptor(descriptor) ? descriptor : undefined;
};

/** A fetch the host was told to stop is not a failure. */
const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === "AbortError";

const fieldOf = (raw: unknown, field: string): unknown =>
  isRecord(raw) ? raw[field] : undefined;

const asLoadResult = (raw: unknown): LoadResult => {
  if (typeof raw !== "object" || raw === null) return { items: [] };
  const cursor: unknown = fieldOf(raw, "cursor");
  return {
    items: itemsOf(fieldOf(raw, "items")),
    ...(cursor === undefined ? {} : { cursor }),
  };
};

/** No result keeps the items that were sorted. */
const asSortResult = (raw: unknown): SortResult => {
  if (typeof raw !== "object" || raw === null) return undefined;
  return { items: itemsOf(fieldOf(raw, "items")) };
};

const textField = (item: unknown, field: string): string | undefined => {
  const raw: unknown = fieldOf(item, field);
  return typeof raw === "string" && raw.length > 0 ? raw : undefined;
};

const toRow = (item: unknown, index: number): AsyncListRow => {
  const value = textField(item, "value") ?? String(index);
  const label = textField(item, "label") ?? value;
  return { value, label, index };
};

type Ctx = AsyncListContext;

type ScopeLike = ViewFor<AsyncListContext, AsyncListEvents, AsyncListState>;
type SlotLike<R> = SlotViewFor<
  R,
  AsyncListContext,
  AsyncListEvents,
  AsyncListState
>;

/** Per-bridge async state, keyed by the root element the bridge owns. */
interface AsyncView {
  aborting: AbortController | undefined;
  seq: number;
  lastDependencies: string | undefined;
}
const viewByRoot = new WeakMap<Element, AsyncView>();
const viewOf = (root: Element): AsyncView => {
  let view = viewByRoot.get(root);
  if (view === undefined) {
    view = {
      aborting: undefined,
      seq: 0,
      lastDependencies: undefined,
    };
    viewByRoot.set(root, view);
  }
  return view;
};

/** Stale resolutions drop where they land; the previous fetch is told to stop. */
const advanceSequence = (view: AsyncView): number => {
  view.seq += 1;
  view.aborting?.abort();
  view.aborting = undefined;
  return view.seq;
};

type SettledSend = (
  event: { readonly type: string } & Record<string, unknown>,
) => void;

const isBusy = (state: AsyncListState): boolean =>
  state === "loading" || state === "sorting";

const triggerActive = (
  descriptor: SortDescriptor | null | undefined,
  trigger: SortTrigger,
): boolean =>
  descriptor?.column === trigger.column &&
  descriptor?.direction === trigger.direction;

const startFetch = (
  view: AsyncView,
  send: SettledSend,
  load: LoadFn,
  event: { readonly type: string } & Record<string, unknown>,
  context: Ctx,
): void => {
  const mine = advanceSequence(view);
  const controller = new AbortController();
  view.aborting = controller;
  const loadMore = event.type === "LOAD_MORE";
  const details: LoadDetails = {
    signal: controller.signal,
    filterText: event.type === "FILTER"
      ? filterTextOf(event)
      : context.filterText,
    cursor: loadMore ? context.cursor : null,
    sortDescriptor: event.type === "SORT"
      ? descriptorOf(event)
      : context.sortDescriptor ?? undefined,
  };
  let pending: Promise<unknown>;
  try {
    pending = load(details);
  } catch (error: unknown) {
    if (mine === view.seq) send({ type: "ERROR", error });
    return;
  }
  void Promise.resolve(pending).then(
    (result: unknown) => {
      if (mine !== view.seq) return;
      const resolved = asLoadResult(result);
      send({
        type: "SUCCESS",
        items: resolved.items,
        cursor: resolved.cursor,
        append: loadMore,
      });
    },
    (error: unknown) => {
      if (mine !== view.seq) return;
      if (isAbortError(error)) return;
      send({ type: "ERROR", error });
    },
  );
};

const startSort = (
  view: AsyncView,
  send: SettledSend,
  sort: SortFn,
  event: { readonly type: string } & Record<string, unknown>,
  context: Ctx,
): void => {
  const mine = advanceSequence(view);
  const details: SortDetails = {
    items: context.items,
    descriptor: event.type === "SORT"
      ? descriptorOf(event)
      : context.sortDescriptor ?? undefined,
    filterText: context.filterText,
  };
  let settled: SortResult | Promise<SortResult>;
  try {
    settled = sort(details);
  } catch (error: unknown) {
    if (mine === view.seq) send({ type: "ERROR", error });
    return;
  }
  void Promise.resolve(settled).then(
    (result: unknown) => {
      if (mine !== view.seq) return;
      const resolved = asSortResult(result);
      send({
        type: "SUCCESS",
        items: resolved?.items ?? context.items,
        cursor: null,
        append: false,
      });
    },
    (error: unknown) => {
      if (mine !== view.seq) return;
      send({ type: "ERROR", error });
    },
  );
};

const def = {
  name: "async-list",
  elementProps: {
    initialFilterText: coerceAttrValue,
    initialItems: coerceAttrValue,
    initialSortDescriptor: coerceAttrValue,
    load: null,
    sortFn: null,
  },
  machine: (args: AsyncListArgs, authored: (name: string) => boolean) =>
    asyncListMachine(args, authored),
  start: "idle",
  // `autoReload` loads once at mount; the reconcile watcher answers every
  // dependency change after it.
  establish: (raw) => {
    return raw["autoReload"] === true ? [{ type: "RELOAD" }] : [];
  },
  // Runs after every transmit: which event needs which async work, with the
  // state the send landed in.
  settled: ({ event, before, after, root, send }) => {
    const view = viewOf(root());
    const load: unknown = after.context.load;
    const beforeState = before.state;
    const afterCtx = after.context;
    const afterState = after.state;
    if (event.type === "ABORT") {
      if (beforeState !== "idle") advanceSequence(view);
      return;
    }
    if (event.type === "SUCCESS" || event.type === "ERROR") return;
    if (afterState === "sorting") {
      const sort = after.context.sortFn;
      if (!isSortFn(sort)) return;
      startSort(view, send, sort, event, afterCtx);
      return;
    }
    if (!isLoadFn(load)) {
      if (afterState === "loading") {
        send({
          type: "SUCCESS",
          items: afterCtx.initialItems,
          cursor: null,
        });
      }
      return;
    }
    if (afterState === "loading") {
      startFetch(view, send, load, event, afterCtx);
    }
  },
  // Merge runs BEFORE the send so a sort issued right after a host sortFn
  // write takes the client-side branch; reconcile would be too late.
  scalarsOf: (parsed) => ({
    hasSortFn: isSortFn(parsed["sortFn"]),
    load: parsed["load"],
    sortFn: parsed["sortFn"],
  }),
  reconcile: ({ context, parsed, send }) => {
    // Mount hash is captured, never dispatched; autoReload owns the mount load.
    const raw: unknown = parsed["dependencies"];
    const dependencies = itemsOf(raw).filter((dependency) =>
      Boolean(dependency)
    ).join(",");
    if (context.dependenciesHash === undefined) {
      context.dependenciesHash = dependencies;
      return false;
    }
    if (dependencies !== context.dependenciesHash) {
      context.dependenciesHash = dependencies;
      send({ type: "RELOAD" });
      return true;
    }
    return false;
  },
  parts: {
    root: {
      attrs: (scope: ScopeLike) => ({
        "data-state": scope.state,
      }),
    },
    progress: {
      variants: (scope: ScopeLike) => ({
        loading: scope.state === "loading",
        sorting: scope.state === "sorting",
      }),
      attrs: (scope: ScopeLike) => ({
        role: "progressbar",
        ...ariaHidden(true),
        ...ariaBusy(isBusy(scope.state)),
        "data-state": scope.state,
      }),
    },
    list: {
      attrs: (scope) => {
        const count = scope.context.items.length;
        return {
          role: "list",
          ...ariaBusy(isBusy(scope.state)),
          "data-state": scope.state,
          "data-empty": dataAttr(count === 0),
        };
      },
    },
    empty: {
      variants: (scope) => ({
        empty: scope.context.items.length === 0,
        notEmpty: scope.context.items.length > 0,
      }),
      attrs: (scope) => {
        const count = scope.context.items.length;
        return {
          "data-empty": dataAttr(count === 0),
        };
      },
    },
    error: {
      variants: (scope) => ({
        error: scope.context.error !== undefined,
        idle: scope.context.error === undefined,
      }),
      attrs: (scope) => {
        const failed = scope.context.error !== undefined;
        return {
          role: "alert",
          "data-state": failed ? "error" : "idle",
        };
      },
    },
    filterInput: {
      id: "filter",
      attrs: (scope) => {
        const ctx = scope.context;
        return {
          type: "text",
          value: ctx.filterText,
          placeholder: "Filter",
          autoComplete: "off",
          "data-state": scope.state,
          onInput: (event: InputEvent): void => {
            const target = event.currentTarget;
            if (!(target instanceof HTMLInputElement)) return;
            scope.send({ type: "FILTER", filterText: target.value });
          },
        };
      },
    },
    clearFilter: {
      id: "clear-filter",
      variants: (scope) => ({
        filled: scope.context.filterText.length > 0,
      }),
      attrs: (scope) => {
        const empty = scope.context.filterText.length === 0;
        return {
          type: "button",
          "aria-label": "Clear filter",
          "data-filled": dataAttr(!empty),
          hidden: empty,
          onClick: (): void => scope.send({ type: "FILTER", filterText: "" }),
        };
      },
    },
    reload: {
      variants: (scope: ScopeLike) => ({
        loading: scope.state === "loading",
      }),
      attrs: (scope: ScopeLike) => ({
        type: "button",
        "data-state": scope.state,
        onClick: (): void => scope.send({ type: "RELOAD" }),
      }),
    },
    loadMore: {
      id: "load-more",
      variants: (scope) => ({
        more: scope.context.cursor != null,
      }),
      attrs: (scope) => {
        const ctx = scope.context;
        const more = ctx.cursor != null;
        return {
          type: "button",
          "data-state": scope.state,
          "data-more": dataAttr(more),
          hidden: !more,
          disabled: isBusy(scope.state),
          onClick: (): void => scope.send({ type: "LOAD_MORE" }),
        };
      },
    },
    sentinel: {
      attrs: (scope) => {
        const ctx = scope.context;
        const more = ctx.cursor != null;
        return {
          ...ariaHidden(true),
          "data-state": scope.state,
          hidden: !more,
          "data-more": dataAttr(more),
          "use:infinite-scroll": {
            enabled: more,
            onLoadMore: (): void => scope.send({ type: "LOAD_MORE" }),
          },
        };
      },
    },
  },
  slots: {
    item: {
      indexes: (context: AsyncListContext) => rowsFor(context.items),
      attrs: (scope: SlotLike<AsyncListRow>) => {
        const row = scope.slot;
        return {
          id: scope.id("item", row.value),
          role: "listitem",
          "data-value": row.value,
          "data-index": row.index,
        };
      },
    },
    sortTrigger: {
      id: "sort-trigger",
      indexes: () => [],
      variants: (scope: SlotLike<SortTrigger>) => ({
        active: triggerActive(scope.context.sortDescriptor, scope.slot),
      }),
      attrs: (scope: SlotLike<SortTrigger>) => {
        const trigger = scope.slot;
        const ctx = scope.context;
        const active = triggerActive(ctx.sortDescriptor, trigger);
        return {
          id: scope.id("sortTrigger", `${trigger.column}:${trigger.direction}`),
          type: "button",
          "data-state": scope.state,
          "data-active": dataAttr(active),
          ...ariaPressed(active),
          onClick: (): void =>
            scope.send({ type: "SORT", sortDescriptor: trigger }),
        };
      },
    },
  },
  commands: {
    abort: { event: () => ({ type: "ABORT" }) },
    reload: { event: () => ({ type: "RELOAD" }) },
    loadMore: { event: () => ({ type: "LOAD_MORE" }) },
    sort: {
      event: ([descriptor]: [descriptor: SortDescriptor]) => ({
        type: "SORT" as const,
        sortDescriptor: descriptor,
      }),
    },
    setFilterText: {
      event: ([text]: [text: string]) => ({
        type: "FILTER" as const,
        filterText: text,
      }),
    },
    clearFilter: { event: () => ({ type: "FILTER", filterText: "" }) },
  },
  readers: {
    items: { read: (context) => [...context.items] },
    loading: {
      read: (_context, state) => isBusy(state),
    },
    sorting: { read: (_context, state) => state === "sorting" },
    empty: { read: (context) => context.items.length === 0 },
    hasMore: { read: (context) => context.cursor != null },
    error: { read: (context) => context.error },
    filterText: { read: (context) => context.filterText },
    cursor: { read: (context) => context.cursor ?? undefined },
    sortDescriptor: { read: (context) => context.sortDescriptor ?? undefined },
  },
  methods: {
    getRows: {
      call: (context) => rowsFor(context.items),
    },
  },
  events: {
    "load-success": {
      prop: "onSuccess",
      watch: () => [],
      detail: () => ({ items: [] }),
      select: (event) => {
        if (event.type !== "SUCCESS") return null;
        return { items: [...itemsOf(event["items"])] };
      },
    },
    "load-error": {
      prop: "onError",
      watch: () => [],
      detail: () => ({ error: undefined }),
      select: (event) =>
        event.type === "ERROR" ? { error: event["error"] } : null,
    },
  },
} satisfies ComponentDef<
  AsyncListContext,
  AsyncListEvents,
  Record<string, unknown>,
  AsyncListArgs,
  AsyncListState
>;

/** Rows memoized on items identity: a fresh row per read would detach
 * in-flight gestures. Pure data, so sharing across bridges is correct. */
const rowsByItems = new WeakMap<readonly unknown[], readonly AsyncListRow[]>();
const rowsFor = (items: readonly unknown[]): readonly AsyncListRow[] => {
  const hit = rowsByItems.get(items);
  if (hit !== undefined) return hit;
  const rows = items.map(toRow);
  rowsByItems.set(items, rows);
  return rows;
};

export type AsyncListApi = ApiOf<typeof def>;
/** Async list for loading, filtering and sorting items from an async source. Includes root, progress, list, empty, error, filter input, reload, load more and sentinel parts. */
export const asyncList = defineComponent(def);
