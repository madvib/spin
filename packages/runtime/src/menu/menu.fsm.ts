import {
  createMachine,
  type Machine,
  type MachineSpec,
  type Service,
} from "@spinjs/spin/machines";
import type {
  MenuArgs,
  MenuContext,
  MenuEntry,
  MenuState,
} from "./menu.state.ts";
import { initial, isMenuGroup } from "./menu.state.ts";
import type { MenuEvent, MenuEvents } from "./menu.events.ts";
const clearAnchor = (): Partial<MenuContext> => {
  return ({ anchorPoint: null });
};

const clearAll = (): Partial<MenuContext> => {
  return ({ highlightedValue: null, openSubmenu: null, anchorPoint: null });
};

/**
 * Menu machine: open/closed, plus where the highlight sits.
 *
 * The machine this replaces has six states, and the interesting fact is
 * what they are: `opening`, `opening:contextmenu` and `closing` are not
 * structure — they exist to hold a timer (hover-intent delay, long-press,
 * close delay). In this architecture timers are reflexes, so they leave:
 * `use:hover-intent` and `use:long-press` are actions on the trigger that
 * send OPEN when the delay elapses, and the machine has no transitional
 * states at all.
 *
 * A submenu is not a second machine — `openSubmenu` names the parent row
 * whose level is showing, and the highlight roams both levels in one
 * field. The child's highlight keeps the level open; the parent's closes
 * it. This is why a flat fork covers a menu: there is no genuine
 * hierarchy to model, only one open level at a time.
 *
 * Context-menu anchoring (`anchorPoint`) stays: it is input, like a
 * click coordinate, not state that transitions.
 */

const config: MachineSpec<MenuContext, MenuEvents, MenuState> = {
  id: "menu",
  initial: "closed",
  context: {
    highlightedValue: null as string | null,
    openSubmenu: null as string | null,
    anchorPoint: null as { x: number; y: number } | null,
    loopFocus: false,
    closeOnSelect: false,
    typeahead: true,
    composite: true,
    entries: [] as readonly MenuEntry[],
  },
  states: {
    closed: {
      on: {
        OPEN: { target: "open", assign: clearAnchor },
        CONTROLLED_OPEN: { target: "open", assign: clearAnchor },
        TRIGGER_CLICK: { target: "open", assign: clearAnchor },
        "ENTRIES.SET": {
          assign: (ctx, event) => {
            return sameEntries(ctx.entries, event.entries)
              ? {}
              : { entries: event.entries };
          },
        },
        CONTEXT_MENU: {
          target: "open",
          assign: (_ctx, e) => {
            return e.type === "CONTEXT_MENU"
              ? { anchorPoint: e.point, highlightedValue: null }
              : {};
          },
        },
      },
    },
    open: {
      on: {
        CLOSE: { target: "closed", assign: clearAll },
        CONTROLLED_CLOSE: { target: "closed", assign: clearAll },
        HIGHLIGHT: {
          assign: (ctx, e) => {
            return e.type === "HIGHLIGHT" && e.value !== ctx.highlightedValue
              ? { highlightedValue: e.value, openSubmenu: null }
              : {};
          },
        },
        SUBMENU_HIGHLIGHT: {
          assign: (ctx, e) => {
            return e.type === "SUBMENU_HIGHLIGHT" &&
                e.value !== ctx.highlightedValue
              ? { highlightedValue: e.value }
              : {};
          },
        },
        "ENTRIES.SET": {
          assign: (ctx, event) => {
            return sameEntries(ctx.entries, event.entries)
              ? {}
              : { entries: event.entries };
          },
        },
        SUBMENU_OPEN: {
          assign: (ctx, e) => {
            return e.type === "SUBMENU_OPEN"
              ? { openSubmenu: e.value, highlightedValue: e.value }
              : { openSubmenu: ctx.openSubmenu };
          },
        },
        SUBMENU_CLOSE: {
          assign: () => {
            return ({ openSubmenu: null });
          },
        },
        ITEM_CLICK: {
          assign: [() => {
            return ({});
          }, clearAll],
        },
      },
    },
  },
};

/** Canonical fields compare (or recurse) in sameEntries; only app metadata walks here. */
const COMPARED: Record<string, true> = {
  value: true,
  label: true,
  shortcut: true,
  icon: true,
  disabled: true,
  checked: true,
  children: true,
  separator: true,
  group: true,
  items: true,
};

const sameExtras = (a: MenuEntry, b: MenuEntry): boolean => {
  const left = a as unknown as Record<string, unknown>;
  const right = b as unknown as Record<string, unknown>;
  for (const key in left) {
    if (!Object.hasOwn(left, key) || COMPARED[key] === true) continue;
    if (!Object.hasOwn(right, key) || !Object.is(left[key], right[key])) {
      return false;
    }
  }
  for (const key in right) {
    if (!Object.hasOwn(right, key) || COMPARED[key] === true) continue;
    if (!Object.hasOwn(left, key)) return false;
  }
  return true;
};

function sameEntries(
  a: readonly MenuEntry[],
  b: readonly MenuEntry[],
): boolean {
  if (a.length !== b.length) return false;
  return a.every((entry, index) => {
    const other = b[index];
    if (other === undefined) return false;
    const sep = (candidate: MenuEntry): boolean =>
      "separator" in candidate && candidate.separator === true;
    if (sep(entry) || sep(other)) return sep(entry) === sep(other);
    if (isMenuGroup(entry) || isMenuGroup(other)) {
      if (!isMenuGroup(entry) || !isMenuGroup(other)) return false;
      if (entry.group !== other.group) return false;
      if (!sameEntries(entry.items, other.items)) return false;
      return sameExtras(entry, other);
    }
    if (!("value" in entry) || !("value" in other)) return false;
    if (entry.value !== other.value || entry.label !== other.label) return false;
    if (entry.shortcut !== other.shortcut) return false;
    if ("icon" in entry || "icon" in other) {
      if (!("icon" in entry) || !("icon" in other)) return false;
      if (entry.icon !== other.icon) return false;
    }
    if (entry.disabled !== other.disabled) return false;
    if (entry.checked !== other.checked) return false;
    if (!sameEntries(entry.children ?? [], other.children ?? [])) return false;
    return sameExtras(entry, other);
  });
}


export type MenuService = Service<MenuContext, MenuEvent>;

export function menuMachine(
  args: MenuArgs = {},
  authored: (name: string) => boolean,
): Machine<MenuContext, MenuEvents, MenuState> {
  return createMachine<MenuContext, MenuEvents, MenuState>({
    ...config,
    context: initial(args, authored),
    /**
     * The `open` prop is NOT here: it drives the machine's STATE, not a
     * context field, so the element's reconcile keeps it in step.
     *
     * `items` IS here, though no context field reads it: the field list is
     * what declares the element's props, and a host-written `items` that
     * the element never declared lands as a dead own-property instead of
     * reaching reconcile's ENTRIES.SET.
     */
    fields: {
      items: {},
    },
  });
}
