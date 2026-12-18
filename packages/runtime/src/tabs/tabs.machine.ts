import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaControls,
  ariaLabelledBy,
  ariaOrientation,
  type ComponentDef,
  defineComponent,
  isComposing,
  optionRow,
  type ViewFor,
} from "../runtime/index.ts";
import { listFocus, ROVING_KEYS } from "../shared/keyboard.ts";
import { tabsMachine } from "./tabs.fsm.ts";

export { tabsMachine } from "./tabs.fsm.ts";
import type {
  TabsArgs,
  TabsContext,
  TabsItem,
  TabsState,
} from "./tabs.state.ts";
import type { TabsEvents } from "./tabs.events.ts";

export type { TabsArgs, TabsState };

export type { TabsItem };
type TabScope = ViewFor<TabsContext, TabsEvents, TabsState> & {
  readonly slot?: TabsItem;
};
type SlotScope = ViewFor<TabsContext, TabsEvents, TabsState> & {
  readonly slot: TabsItem;
};

const orientationVariants = (
  scope: ViewFor<TabsContext, TabsEvents, TabsState>,
) => ({
  horizontal: scope.context.orientation !== "vertical",
  vertical: scope.context.orientation === "vertical",
});

const selectedVariants = (scope: TabScope) => {
  const row = scope.slot;
  const selected = row !== undefined && scope.context.value === row.value;
  return {
    selected,
    notSelected: !selected,
    ...orientationVariants(scope),
  };
};

const neighbor = (
  context: TabsContext,
  value: string,
  direction: 1 | -1,
): string | null => {
  const items = context.items;
  const idx = items.findIndex((item) => item.value === value);
  if (idx === -1) return null;
  const next = idx + direction;
  if (next < 0 || next >= items.length) {
    return context.loopFocus
      ? (items[(next + items.length) % items.length]?.value ?? null)
      : null;
  }
  return items[next]?.value ?? null;
};

export const def = {
  name: "tabs",
  elementProps: {
    activationMode: coerceAttrValue,
    composite: attrParsers.bool,
    defaultValue: coerceAttrValue,
    deselectable: attrParsers.bool,
    items: attrParsers["object[]"],
    loopFocus: attrParsers.bool,
    orientation: coerceAttrValue,
    value: coerceAttrValue,
  },
  machine: (args: TabsArgs, authored) => tabsMachine(args, authored),
  start: "idle",
  parts: {
    root: {
      variants: orientationVariants,
    },
    list: {
      variants: orientationVariants,
      attrs: (scope: ViewFor<TabsContext, TabsEvents, TabsState>) => ({
        role: "tablist",
        ...listFocus(scope.send),
        ...ariaOrientation(
          scope.context.orientation === "vertical" ? "vertical" : undefined,
        ),
      }),
    },
    trigger: {
      variants: selectedVariants,
      attrs: (scope: SlotScope) => {
        const row = scope.slot;
        const isSelected = scope.context.value === row.value;
        return {
          id: scope.id("trigger", row.value),
          type: "button",
          role: "tab",
          ...optionRow({ selected: isSelected ? "true" : "false" }),
          ...ariaControls(scope, { part: "content", slot: row.value }),
          tabindex: isSelected ? 0 : -1,
          onClick: () => {
            scope.send({ type: "TAB.SELECT", value: row.value });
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
            scope.send({ type: "TAB.SELECT", value: target });
          },
        };
      },
    },
    content: {
      variants: selectedVariants,
      attrs: (scope: SlotScope) => {
        const row = scope.slot;
        const isSelected = scope.context.value === row.value;
        return {
          id: scope.id("content", row.value),
          role: "tabpanel",
          ...ariaLabelledBy(scope, { part: "trigger", slot: row.value }),
          hidden: isSelected ? undefined : true,
        };
      },
    },
  },
  commands: {
    select: {
      event: ([value]: [value: string]) => ({ type: "TAB.SELECT", value }),
    },
  },
  readers: {
    value: { read: (context: TabsContext) => context.value },
    items: { read: (context: TabsContext) => context.items },
  },
  events: {
    "value-change": {
      prop: "onValueChange",
      watch: (context: TabsContext) => [context.value],
      detail: (watched: readonly [string]) => ({ value: watched[0] }),
    },
  },
  settled: ({ event, focus }) => {
    if (event.type !== "TAB.SELECT") return;
    const value = event["value"];
    if (typeof value === "string") focus("trigger", value);
  },
} satisfies ComponentDef<
  TabsContext,
  TabsEvents,
  Record<string, unknown>,
  TabsArgs,
  TabsState
>;

export type TabsApi = ApiOf<typeof def>;
/** Tabs for switching between tab triggers and content panels. Includes root, list, trigger and content parts. */
export const tabs = defineComponent(def);
