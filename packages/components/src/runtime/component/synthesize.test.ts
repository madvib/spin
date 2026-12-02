import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { createMachine } from "@spinjs/components/fsm";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "../core/signal.ts";
import { bindSpread } from "../directives/spread.ts";
import type { ApiOf, ComponentDef, SlotViewFor, ViewFor } from "./define.ts";
import { defineComponent } from "./synthesize.ts";

const { window } = parseHTML("<!doctype html><html><body></body></html>");
const { document } = window;
Object.assign(globalThis, { document });

interface DemoRow {
  readonly value: string;
  readonly label: string;
}

interface DemoContext {
  disabled: boolean;
  items: readonly DemoRow[];
  active: string | null;
}

type DemoEvents = {
  OPEN: object;
  CLOSE: object;
  DISABLE: { disabled: boolean };
  ACTIVE: { value: string | null };
};

type DemoState = "idle" | "open";
type DemoSlotView = SlotViewFor<DemoRow, DemoContext, DemoEvents, DemoState>;
type DemoTabView = ViewFor<DemoContext, DemoEvents, DemoState> & { readonly slot: DemoRow };

const demoDef = {
  name: "demo",
  machine: (args: { items?: readonly DemoRow[]; disabled?: boolean }) =>
    createMachine<DemoContext, DemoEvents, DemoState>({
      id: "demo",
      initial: "idle",
      context: {
        disabled: args.disabled ?? false,
        items: args.items ?? [],
        active: null,
      },
      states: {
        idle: { on: { OPEN: { target: "open" } } },
        open: { on: { CLOSE: { target: "idle" } } },
      },
      on: {
        DISABLE: {
          assign: (_ctx, event) =>
            event.type === "DISABLE" ? { disabled: event.disabled } : {},
        },
        ACTIVE: {
          assign: (_ctx, event) =>
            event.type === "ACTIVE" ? { active: event.value } : {},
        },
      },
    }),
  parts: {
    root: {
      attrs: () => ({ role: "group" }),
    },
    trigger: {
      variants: (scope) => ({
        closed: scope.state !== "open",
        open: scope.state === "open",
        disabled: scope.context.disabled,
      }),
      attrs: (scope) => ({
        type: "button",
        "aria-expanded": scope.state === "open",
      }),
    },
    thumb: {
      variants: (scope) => ({
        disabled: scope.context.disabled,
      }),
      attrs: (_scope, arg?: { readonly needle?: boolean }) => ({
        "data-needle": arg?.needle === true ? "yes" : undefined,
      }),
    },
    tab: {
      variants: (scope: DemoTabView) => ({
        active: scope.context.active === scope.slot.value,
      }),
      attrs: (scope: DemoTabView) => ({
        "data-val": scope.slot.value,
      }),
    },
  },
  slots: {
    item: {
      indexes: (context) => context.items,
      variants: (scope: DemoSlotView) => ({
        active: scope.context.active === scope.slot.value,
      }),
      attrs: (scope: DemoSlotView) => ({
        role: "option",
        "aria-selected": scope.context.active === scope.slot.value,
      }),
    },
  },
  commands: {
    open: { event: () => ({ type: "OPEN" as const }) },
    close: { event: () => ({ type: "CLOSE" as const }) },
    setDisabled: {
      event: ([disabled]: [disabled: boolean]) => ({ type: "DISABLE" as const, disabled }),
    },
    setActive: {
      event: ([value]: [value: string | null]) => ({ type: "ACTIVE" as const, value }),
    },
  },
  events: {},
} satisfies ComponentDef<DemoContext, DemoEvents, Record<string, unknown>, { items?: readonly DemoRow[]; disabled?: boolean }, DemoState>;

type DemoApi = ApiOf<typeof demoDef>;
const demo = defineComponent(demoDef);

test("noun-first part bags resolve class via classOf in def variant declaration order", () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const items: DemoRow[] = [
    { value: "a", label: "Alpha" },
    { value: "logout", label: "Log out" },
  ];
  const props = signal<Record<string, unknown>>({ items });
  const { api, dispose } = demo.createBridge(() => props(), () => host, "demo-1");
  try {
    const s = api as DemoApi;

    const rootBag = s.Root({ base: "relative w-64" });
    deepStrictEqual(rootBag["class"], "relative w-64");

    // @ts-expect-error root declares no variants
    void (() => s.Root({ open: "bg-primary" }));
    // @ts-expect-error trigger does not declare bogus variant
    void (() => s.Trigger({ bogus: "bg-primary" }));

    const triggerEl = document.createElement("button");
    bindSpread(triggerEl, () =>
      s.Trigger({
        disabled: "bg-surface opacity-50",
        open: "bg-selected text-on-selected",
        closed: "bg-surface-sunken",
        base: "px-3 bg-surface",
      }));

    deepStrictEqual(triggerEl.getAttribute("class"), "px-3 bg-surface-sunken");

    s.open();
    deepStrictEqual(
      triggerEl.getAttribute("class"),
      "px-3 bg-selected text-on-selected",
    );

    s.setDisabled(true);
    deepStrictEqual(triggerEl.getAttribute("class"), "px-3 bg-surface opacity-50");
  } finally {
    dispose();
  }
});

test("slots, parameterized parts, and ClassInput arrays work cleanly", () => {
  const host = document.createElement("div");
  const items: DemoRow[] = [
    { value: "a", label: "Alpha" },
    { value: "logout", label: "Log out" },
  ];
  const { api, dispose } = demo.createBridge(() => ({ items }), () => host, "demo-2");
  try {
    const s = api as DemoApi;

    const logoutBag = s.Item(items[1]!, {
      base: ["flex px-2", { "text-semantic-error": items[1]!.value === "logout" }],
      active: "bg-surface",
    });
    deepStrictEqual(logoutBag["class"], "flex px-2 text-semantic-error");

    s.setActive("logout");
    const activeLogout = s.Item(items[1]!, {
      base: ["flex px-2", { "text-semantic-error": items[1]!.value === "logout" }],
      active: "bg-surface",
    });
    deepStrictEqual(activeLogout["class"], "flex px-2 text-semantic-error bg-surface");

    const plainThumb = s.Thumb({ base: "h-4 w-4" });
    deepStrictEqual(plainThumb["class"], "h-4 w-4");
    deepStrictEqual(plainThumb["data-needle"], undefined);

    const needleThumb = s.Thumb({ needle: true }, { base: "w-1" });
    deepStrictEqual(needleThumb["class"], "w-1");
    deepStrictEqual(needleThumb["data-needle"], "yes");

    const tabBag = s.Tab(items[1]!, { base: "px-2", active: "bg-primary" });
    deepStrictEqual(tabBag["data-val"], "logout");
    deepStrictEqual(tabBag["class"], "px-2 bg-primary");
  } finally {
    dispose();
  }
});
