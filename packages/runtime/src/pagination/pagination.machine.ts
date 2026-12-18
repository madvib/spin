import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaCurrent,
  ariaHidden,
  type ComponentDef,
  defineComponent,
  type ViewFor,
  type SlotViewFor,
} from "../runtime/index.ts";
import {
  nextPage as nextPageFn,
  pageItems,
  pageOptions,
  pageRange,
  type PaginationArgs,
  type PaginationContext,
  type PaginationState,
  previousPage,
  totalPages,
} from "./pagination.state.ts";
import { paginationMachine } from "./pagination.fsm.ts";

export { paginationMachine } from "./pagination.fsm.ts";
import type {
  PaginationEvent,
  PaginationEvents,
  PaginationPageItem,
} from "./pagination.events.ts";
export type { PaginationArgs, PaginationState };

type ScopeLike = ViewFor<PaginationContext, PaginationEvents, PaginationState>;
type SlotLike<R> = SlotViewFor<
  R,
  PaginationContext,
  PaginationEvents,
  PaginationState
>;

/** Stable item-array identity per window, keyed by bridge context so
 * entries die with the instance (a module Map would grow unbounded). */
const itemsCache = new WeakMap<
  PaginationContext,
  Map<string, ReturnType<typeof pageItems>>
>();
const windowItems = (
  context: PaginationContext,
): ReturnType<typeof pageItems> => {
  let perContext = itemsCache.get(context);
  if (perContext === undefined) {
    perContext = new Map();
    itemsCache.set(context, perContext);
  }
  const key = [
    context.page,
    context.pageSize,
    context.count,
    context.siblingCount,
    context.boundaryCount,
  ].join("|");
  const hit = perContext.get(key);
  if (hit !== undefined) return hit;
  const made = pageItems(context);
  perContext.set(key, made);
  return made;
};

const itemLabelOf = (context: PaginationContext, value: number): string => {
  const total = totalPages(context);
  const last = total > 1 && value === total ? "last page, " : "";
  return `${last}page ${value}`;
};

const triggerBag = (
  scope: ScopeLike,
  label: string | undefined,
  enabled: boolean,
  type: keyof PaginationEvents,
): Record<string, unknown> => ({
  type: "button",
  "aria-label": label,
  disabled: enabled ? undefined : true,
  onClick: (e: MouseEvent) => {
    if (e.defaultPrevented) return;
    scope.send({ type } as PaginationEvent);
  },
});

export const def = {
  name: "pagination",
  elementProps: {
    boundaryCount: attrParsers.int,
    count: attrParsers.int,
    defaultBoundaryCount: coerceAttrValue,
    firstLabel: coerceAttrValue,
    label: coerceAttrValue,
    lastLabel: coerceAttrValue,
    nextLabel: coerceAttrValue,
    page: attrParsers.int,
    pageSize: attrParsers.int,
    prevLabel: coerceAttrValue,
    siblingCount: attrParsers.int,
  },
  machine: (args: PaginationArgs, authored: (name: string) => boolean) =>
    paginationMachine(args, authored),
  start: "idle",
  parts: {
    root: {
      attrs: (scope: ScopeLike) => ({
        role: "navigation",
        "aria-label": scope.context.label,
      }),
    },
    firstTrigger: {
      id: "first",
      attrs: (scope: ScopeLike) =>
        triggerBag(
          scope,
          scope.context.firstLabel,
          scope.context.page !== 1,
          "FIRST_PAGE",
        ),
    },
    prevTrigger: {
      id: "prev",
      attrs: (scope: ScopeLike) =>
        triggerBag(
          scope,
          scope.context.prevLabel,
          previousPage(scope.context) !== null,
          "PREVIOUS_PAGE",
        ),
    },
    nextTrigger: {
      id: "next",
      attrs: (scope: ScopeLike) =>
        triggerBag(
          scope,
          scope.context.nextLabel,
          nextPageFn(scope.context) !== null,
          "NEXT_PAGE",
        ),
    },
    lastTrigger: {
      id: "last",
      attrs: (scope: ScopeLike) => {
        const ctx = scope.context;
        return triggerBag(
          scope,
          ctx.lastLabel,
          ctx.page < totalPages(ctx),
          "LAST_PAGE",
        );
      },
    },
  },
  slots: {
    item: {
      indexes: (context: PaginationContext) => windowItems(context),
      variants: (scope: SlotLike<PaginationPageItem>) => {
        const item = scope.slot;
        return {
          current: item.type === "page" && item.value === scope.context.page,
          notCurrent: item.type === "page" && item.value !== scope.context.page,
          hidden: item.type !== "page",
        };
      },
      attrs: (scope: SlotLike<ReturnType<typeof pageItems>[number]>) => {
        const item = scope.slot;
        if (item.type !== "page") {
          return { hidden: true, ...ariaHidden("true"), tabindex: "-1" };
        }
        const current = item.value === scope.context.page;
        return {
          id: scope.id("item", item.value),
          type: "button",
          ...ariaCurrent(current ? "page" : undefined),
          "aria-label": itemLabelOf(scope.context, item.value),
          onClick: (e: MouseEvent) => {
            if (e.defaultPrevented) return;
            scope.send({ type: "SET_PAGE", page: item.value });
          },
        };
      },
    },
    ellipsis: {
      indexes: (context: PaginationContext) => windowItems(context),
      variants: (scope: SlotLike<PaginationPageItem>) => ({
        hidden: scope.slot.type !== "ellipsis",
      }),
      attrs: (scope: SlotLike<ReturnType<typeof pageItems>[number]>) => {
        const item = scope.slot;
        if (item.type !== "ellipsis") {
          return { hidden: true, ...ariaHidden("true") };
        }
        return {
          id: scope.id("ellipsis", item.index),
          ...ariaHidden("true"),
        };
      },
    },
  },
  commands: {
    setPage: {
      event: ([page]: [page: number]) => ({ type: "SET_PAGE", page }),
    },
    setPageSize: {
      event: ([size]: [size: number]) => ({
        type: "SET_PAGE_SIZE",
        pageSize: size,
      }),
    },
    goToFirstPage: { event: () => ({ type: "FIRST_PAGE" }) },
    goToLastPage: { event: () => ({ type: "LAST_PAGE" }) },
    goToNextPage: { event: () => ({ type: "NEXT_PAGE" }) },
    goToPrevPage: { event: () => ({ type: "PREVIOUS_PAGE" }) },
  },
  readers: {
    page: { read: (context) => context.page },
    pageSize: { read: (context) => context.pageSize },
    count: { read: (context) => context.count },
    totalPages: { read: (context) => totalPages(context) },
    pageRange: { read: (context) => ({ ...pageRange(context) }) },
    previousPage: { read: (context) => previousPage(context) },
    nextPage: { read: (context) => nextPageFn(context) },
    firstPage: { read: (context) => context.page === 1 },
    lastPage: { read: (context) => context.page >= totalPages(context) },
    pageOptions: { read: (context) => pageOptions(context) },
  },
  methods: {
    getItems: {
      call: (context) => windowItems(context),
    },
    getItemLabel: {
      call: (context, _state, [value]: [value: number]) =>
        itemLabelOf(context, value),
    },
  },
  events: {
    "page-change": {
      prop: "onPageChange",
      watch: (context) => [context.page, context.pageSize],
      detail: (_watched, _event, _props, context: PaginationContext) => ({
        page: context.page,
        pageSize: context.pageSize,
      }),
    },
    "page-size-change": {
      prop: "onPageSizeChange",
      watch: (context) => [context.pageSize],
      detail: (watched: readonly unknown[]) => {
        const size = watched[0];
        return { pageSize: typeof size === "number" ? size : 0 };
      },
      select: (event, before, after) => {
        if (event.type !== "SET_PAGE_SIZE") return null;
        const beforeSize = before.pageSize;
        const afterSize = after.pageSize;
        if (beforeSize === afterSize) return null;
        return { pageSize: afterSize };
      },
    },
  },
} satisfies ComponentDef<
  PaginationContext,
  PaginationEvents,
  Record<string, unknown>,
  PaginationArgs,
  PaginationState
>;

export type PaginationApi = ApiOf<typeof def>;

/** Pagination for moving between pages and changing page size. Includes root, first/prev/next/last triggers and item/ellipsis slots. */
export const pagination = defineComponent(def);
