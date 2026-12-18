import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaLabelledBy,
  type ComponentDef,
  defineComponent,
  isComposing,
  type ViewFor,
} from "../runtime/index.ts";
import { listFocus, ROVING_KEYS } from "../shared/keyboard.ts";
import { tocMachine } from "./toc.fsm.ts";

export { tocMachine } from "./toc.fsm.ts";
import {
  itemState,
  type TocArgs,
  type TocContext,
  type TocItem,
  type TocItemState,
  type TocRow,
  type TocState,
} from "./toc.state.ts";
import type { TocEvents } from "./toc.events.ts";

export type { TocArgs, TocItem, TocItemState, TocRow, TocState };

type TocItemView = ViewFor<TocContext, TocEvents, TocState> & {
  readonly slot: TocItem;
};

const DEFAULT_DEPTH = 2;

/** Slot rows arrive untyped: only a row with a string value is usable. */
const slotRow = (scope: { readonly slot: TocItem }): TocItem | null => {
  const row: unknown = scope.slot;
  if (typeof row !== "object" || row === null || !("value" in row)) return null;
  const value: unknown = row.value;
  return typeof value === "string" && value.length > 0 ? scope.slot : null;
};

const neighbor = (
  context: TocContext,
  value: string,
  direction: 1 | -1,
): string | null => {
  const items = context.items;
  const idx = items.findIndex((item) => item.value === value);
  if (idx === -1) return null;
  const next = idx + direction;
  if (next < 0 || next >= items.length) return null;
  return items[next]?.value ?? null;
};

export const def = {
  name: "toc",
  elementProps: {
    activeIds: coerceAttrValue,
    autoScroll: attrParsers.bool,
    defaultActiveIds: coerceAttrValue,
    items: attrParsers["object[]"],
    multiple: attrParsers.bool,
    rootMargin: coerceAttrValue,
    scrollBehavior: coerceAttrValue,
  },
  machine: (args: TocArgs, authored: (name: string) => boolean) =>
    tocMachine(args, authored),
  start: "idle",
  parts: {
    root: {},
    nav: {
      attrs: () => ({
        "aria-label": "On this page",
      }),
    },
    title: {
      attrs: (scope: ViewFor<TocContext, TocEvents, TocState>) => ({
        id: scope.id("title"),
      }),
    },
    list: {
      attrs: (scope: ViewFor<TocContext, TocEvents, TocState>) => ({
        role: "list",
        ...listFocus(scope.send),
        ...ariaLabelledBy(scope, { part: "title" }),
      }),
    },
    indicator: {
      variants: (scope) => ({
        active: scope.context.activeIds.length > 0,
        inactive: scope.context.activeIds.length === 0,
      }),
      attrs: (scope: ViewFor<TocContext, TocEvents, TocState>) => ({
        "aria-hidden": "true",
        "data-active": scope.context.activeIds.length > 0 ? "" : undefined,
      }),
    },
    item: {
      variants: (scope: TocItemView) => {
        const row = slotRow(scope);
        if (row === null) {
          return { active: false, first: false, last: false };
        }
        const st = itemState(scope.context, row);
        return {
          active: st.active,
          first: st.first,
          last: st.last,
        };
      },
      attrs: (
        scope: ViewFor<TocContext, TocEvents, TocState> & {
          readonly slot: TocItem;
        },
      ) => {
        const row = slotRow(scope);
        if (row === null) return {};
        const st = itemState(scope.context, row);
        const depth = Number.isFinite(st.depth) ? st.depth : DEFAULT_DEPTH;
        return {
          id: scope.id("item", row.value),
          "data-value": row.value,
          "data-depth": String(depth),
          "data-active": st.active ? "" : undefined,
          "data-first": st.first ? "" : undefined,
          "data-last": st.last ? "" : undefined,
        };
      },
    },
    link: {
      variants: (scope: TocItemView) => {
        const row = slotRow(scope);
        if (row === null) {
          return { active: false, deep: false, first: false, last: false };
        }
        const st = itemState(scope.context, row);
        return {
          active: st.active,
          deep: st.depth > 2,
          first: st.first,
          last: st.last,
        };
      },
      attrs: (
        scope: ViewFor<TocContext, TocEvents, TocState> & {
          readonly slot: TocItem;
        },
      ) => {
        const row = slotRow(scope);
        if (row === null) return {};
        const st = itemState(scope.context, row);
        const depth = Number.isFinite(st.depth) ? st.depth : DEFAULT_DEPTH;
        return {
          id: scope.id("link", row.value),
          href: `#${row.value}`,
          "aria-current": st.active ? "location" : undefined,
          "data-value": row.value,
          "data-depth": String(depth),
          // Numeric depth selectors don't survive extraction; deep rows get a flag.
          "data-deep": depth > 2 ? "" : undefined,
          "data-active": st.active ? "" : undefined,
          onClick: (event: MouseEvent) => {
            if (event.defaultPrevented) return;
            scope.send({ type: "ITEM.SELECT", value: row.value });
          },
          onKeydown: (event: KeyboardEvent) => {
            if (event.defaultPrevented) return;
            if (isComposing(event)) return;
            const intent = ROVING_KEYS[event.key];
            if (intent === undefined) return;
            const items = scope.context.items;
            const target = intent.intent === "next"
              ? neighbor(scope.context, row.value, 1)
              : intent.intent === "prev"
              ? neighbor(scope.context, row.value, -1)
              : intent.intent === "first"
              ? (items[0]?.value ?? null)
              : (items[items.length - 1]?.value ?? null);
            if (target === null) return;
            event.preventDefault();
            scope.send({ type: "ITEM.SELECT", value: target });
          },
        };
      },
    },
  },
  commands: {
    scrollTo: {
      event: ([value]: [value: string]) => ({ type: "ITEM.SELECT", value }),
    },
    setActiveIds: {
      event: ([activeIds]: [activeIds: readonly string[]]) => ({
        type: "ACTIVE.SET",
        activeIds,
      }),
    },
    setItems: {
      event: ([items]: [items: readonly TocRow[]]) => ({
        type: "ITEMS.SET",
        items,
      }),
    },
  },
  readers: {
    items: { read: (context: TocContext) => context.items },
    activeIds: { read: (context: TocContext) => context.activeIds },
    activeItems: {
      read: (context: TocContext) =>
        context.items.filter((item) => context.activeIds.includes(item.value)),
    },
    value: { read: (context: TocContext) => context.activeIds[0] ?? "" },
  },
  methods: {
    getItemState: {
      call: (
        context: TocContext,
        _state: TocState,
        [row]: [row: TocItem | string],
      ) => {
        const usable =
          typeof row === "string" || slotRow({ slot: row }) !== null
            ? row
            : "";
        return itemState(context, usable);
      },
    },
  },
  events: {
    "active-change": {
      prop: "onActiveChange",
      watch: (context: TocContext) => [context.activeIds.join("\0")],
      detail: (watched: readonly unknown[]) => {
        const joined = typeof watched[0] === "string" ? watched[0] : "";
        const activeIds = joined.length > 0 ? joined.split("\0") : [];
        return {
          activeIds,
          value: activeIds[0] ?? "",
        };
      },
    },
  },
  settled: ({ event, focus }) => {
    if (event.type !== "ITEM.SELECT") return;
    const value = event["value"];
    if (typeof value === "string") focus("link", value);
  },
} satisfies ComponentDef<
  TocContext,
  TocEvents,
  Record<string, unknown>,
  TocArgs,
  TocState
>;

export type TocApi = ApiOf<typeof def>;

/** Table of contents for navigating headings and tracking the active section. Includes root, nav, title, list, indicator, item and link parts. */
export const toc = defineComponent(def);
