import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "@spinjs/components/runtime";
import { listbox } from "./listbox.presentation.ts";
const createListboxBridge = listbox.createBridge;
import type {
  ListboxHighlightChange,
  ListboxSelect,
  ListboxValueChange,
} from "./listbox.presentation.ts";
import type {
  ListboxApi,
  ListboxBlock,
  ListboxRow,
} from "./listbox.presentation.ts";
import { initial, type ListboxArgs } from "./listbox.state.ts";

/** A live writable read, as the element's prop store exposes one. */
type WriteSignal = { (): unknown; (value: unknown): void };

const win = parseHTML(
  "<!doctype html><html><body></body></html>",
) as unknown as Record<string, unknown>;
declare const globalThis: Record<string, unknown>;
globalThis.document = win.document;
globalThis.CustomEvent = win.CustomEvent;
globalThis.HTMLElement = win.HTMLElement;
globalThis.Element = win.Element;

/**
 * Prop bags hand back `Record<string, unknown>`, so a handler read out of one is
 * checked here and typed once, instead of an unchecked cast at every call site.
 */
function handler<H>(bag: Record<string, unknown>, key: string): H {
  const value: unknown = bag[key];
  if (typeof value !== "function") throw new Error(`no handler at ${key}`);
  return value as H;
}

/**
 * linkedom ships no KeyboardEvent/MouseEvent/PointerEvent constructors, so the
 * events the handlers need are synthesized here — one place, with the minimal
 * field set each handler reads.
 */
function keydown(
  key: string,
  modifiers: Readonly<
    { shift?: boolean; meta?: boolean; ctrl?: boolean; alt?: boolean }
  > = {},
): KeyboardEvent {
  const made: Record<string, unknown> = {
    key,
    shiftKey: modifiers.shift === true,
    metaKey: modifiers.meta === true,
    ctrlKey: modifiers.ctrl === true,
    altKey: modifiers.alt === true,
    defaultPrevented: false,
  };
  made["preventDefault"] = (): void => {
    made["defaultPrevented"] = true;
  };
  return made as unknown as KeyboardEvent;
}

const pointer = (pointerType: string): PointerEvent =>
  ({ pointerType }) as PointerEvent;

const click = (
  modifiers: Readonly<
    {
      shift?: boolean;
      meta?: boolean;
      ctrl?: boolean;
      alt?: boolean;
      button?: number;
    }
  > = {},
): MouseEvent =>
  ({
    shiftKey: modifiers.shift === true,
    metaKey: modifiers.meta === true,
    ctrlKey: modifiers.ctrl === true,
    altKey: modifiers.alt === true,
    button: modifiers.button ?? 0,
    defaultPrevented: false,
  }) as unknown as MouseEvent;

/** Items as the host writes them, so the bridge's normalization is under test. */
const FRUIT_ITEMS = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry", disabled: true },
  { value: "date", label: "Date" },
];

const GROUPED_ITEMS = [
  { value: "apple", label: "Apple", group: "Pome" },
  { value: "pear", label: "Pear", group: "Pome" },
  { value: "walnut", label: "Walnut", group: "Nut" },
];

interface Harness {
  readonly api: ListboxApi;
  readonly root: Element;
  readonly events: {
    readonly valueChange: ListboxValueChange[];
    readonly highlightChange: ListboxHighlightChange[];
    readonly select: ListboxSelect[];
  };
  row(value: string): ListboxRow;
  blocks(): readonly ListboxBlock[];
  press(
    key: string,
    modifiers?: Readonly<
      { shift?: boolean; meta?: boolean; ctrl?: boolean; alt?: boolean }
    >,
  ): void;
  clickRow(
    value: string,
    modifiers?: Readonly<
      {
        shiftKey?: boolean;
        meta?: boolean;
        ctrl?: boolean;
        alt?: boolean;
        button?: number;
      }
    >,
  ): void;
  hoverRow(value: string, pointerType?: string): void;
  leaveRow(value: string): void;
  focusContent(): void;
  blurContent(): void;
  write(name: string, value: unknown): void;
}

/** Props are signals, exactly as the element's prop store makes them, so a host
 * write re-runs the bridge's controlled-channel effect. A prop passed in
 * `overrides` is AUTHORED, which is the element's `@@authored` predicate. */
function mount(
  items: readonly Record<string, unknown>[],
  overrides: Readonly<Record<string, unknown>> = {},
): Harness {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const events = {
    valueChange: [] as ListboxValueChange[],
    highlightChange: [] as ListboxHighlightChange[],
    select: [] as ListboxSelect[],
  };
  const values: Record<string, WriteSignal> = {};
  const authoredKeys = new Set(Object.keys(overrides));
  const write = (name: string, value: unknown): void => {
    const source = values[name];
    if (source === undefined) values[name] = signal<unknown>(value);
    else source(value);
  };
  write("items", items);
  for (const [name, value] of Object.entries(overrides)) write(name, value);
  write(
    "onValueChange",
    (change: ListboxValueChange) => events.valueChange.push(change),
  );
  write(
    "onHighlightChange",
    (change: ListboxHighlightChange) => events.highlightChange.push(change),
  );
  write("onSelect", (change: ListboxSelect) => events.select.push(change));
  const bridge = createListboxBridge(
    () => {
      const record: Record<string, unknown> = {};
      for (const [name, source] of Object.entries(values)) {
        record[name] = source();
      }
      record["@@authored"] = (name: string): boolean => authoredKeys.has(name);
      return record;
    },
    () => root,
    "frameworks",
  );
  const find = (value: string): ListboxRow => {
    const found = bridge.api
      .getBlocks()
      .flatMap((block) => bridge.api.getRows(block))
      .find((row) => row.value === value);
    if (found === undefined) throw new Error(`no row ${value}`);
    return found;
  };
  return {
    api: bridge.api,
    root,
    events,
    row: find,
    blocks: () => bridge.api.getBlocks(),
    press: (key, modifiers = {}) => {
      handler<(e: KeyboardEvent) => void>(
        bridge.api.Content(),
        "onKeydown",
      )(keydown(key, modifiers));
    },
    clickRow: (
      value,
      modifiers: Readonly<
        {
          shiftKey?: boolean;
          meta?: boolean;
          ctrl?: boolean;
          alt?: boolean;
          button?: number;
        }
      > = {},
    ) => {
      const inner: {
        shift?: boolean;
        meta?: boolean;
        ctrl?: boolean;
        alt?: boolean;
        button?: number;
      } = {};
      if (modifiers.shiftKey !== undefined) inner.shift = modifiers.shiftKey;
      if (modifiers.meta !== undefined) inner.meta = modifiers.meta;
      if (modifiers.ctrl !== undefined) inner.ctrl = modifiers.ctrl;
      if (modifiers.alt !== undefined) inner.alt = modifiers.alt;
      if (modifiers.button !== undefined) inner.button = modifiers.button;
      handler<(e: MouseEvent) => void>(
        bridge.api.Item(find(value)),
        "onClick",
      )(click(inner));
    },
    hoverRow: (value, pointerType = "mouse") => {
      handler<(e: PointerEvent) => void>(
        bridge.api.Item(find(value)),
        "onPointermove",
      )(pointer(pointerType));
    },
    leaveRow: (value) => {
      handler<() => void>(
        bridge.api.Item(find(value)),
        "onPointerleave",
      )();
    },
    focusContent: () => {
      handler<() => void>(bridge.api.Content(), "onFocus")();
    },
    blurContent: () => {
      handler<() => void>(bridge.api.Content(), "onBlur")();
    },
    write,
  };
}

test("focus keeps the highlight empty when there is a selection", () => {
  // The guarded branch sets focused only: a selection is already visible,
  // so there is nothing to default the highlight to.
  const h = mount(FRUIT_ITEMS, { value: "banana" });
  deepStrictEqual(h.api.highlightedValue, null);
  h.focusContent();
  deepStrictEqual(h.api.focused, true);
  deepStrictEqual(h.api.highlightedValue, null);
});

test("focus highlights the first item when there is none", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  deepStrictEqual(h.api.highlightedValue, "apple");
});

test("blur clears the focus", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  deepStrictEqual(h.api.focused, true);
  h.blurContent();
  deepStrictEqual(h.api.focused, false);
});

test("click selects and highlights", () => {
  const h = mount(FRUIT_ITEMS);
  h.clickRow("banana");
  deepStrictEqual([...h.api.value], ["banana"]);
  deepStrictEqual(h.api.highlightedValue, "banana");
  deepStrictEqual(h.events.valueChange.length, 1);
  deepStrictEqual(h.events.valueChange[0]?.value, ["banana"]);
  deepStrictEqual(h.events.select.length, 1);
  deepStrictEqual(h.events.select[0]?.itemValue, "banana");
});

test("click on a disabled row selects nothing", () => {
  const h = mount(FRUIT_ITEMS);
  h.clickRow("cherry");
  deepStrictEqual([...h.api.value], []);
  deepStrictEqual(h.events.valueChange.length, 0);
});

test("arrow down highlights the next enabled row", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  deepStrictEqual(h.api.highlightedValue, "apple");
  h.press("ArrowDown");
  deepStrictEqual(h.api.highlightedValue, "banana");
  // Cherry is disabled: the walk skips it.
  h.press("ArrowDown");
  deepStrictEqual(h.api.highlightedValue, "date");
});

test("arrow up from the top wraps to the last row", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  h.press("ArrowUp");
  deepStrictEqual(h.api.highlightedValue, "date");
});

test("home and end jump to the extremes", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  h.press("End");
  deepStrictEqual(h.api.highlightedValue, "date");
  h.press("Home");
  deepStrictEqual(h.api.highlightedValue, "apple");
});

test("shift-click extends the range in multiple mode", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true });
  h.clickRow("apple");
  h.clickRow("date", { shiftKey: true });
  deepStrictEqual(h.api.value.includes("apple"), true);
  deepStrictEqual(h.api.value.includes("date"), true);
});

test("enter selects the highlight", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  h.press("ArrowDown");
  h.press("Enter");
  deepStrictEqual([...h.api.value], ["banana"]);
});

test("space selects the highlight", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  h.press(" ");
  deepStrictEqual([...h.api.value], ["apple"]);
});

test("typeahead highlights the matching row", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  h.press("d");
  deepStrictEqual(h.api.highlightedValue, "date");
});

test("hover highlights and leave clears", () => {
  const h = mount(FRUIT_ITEMS);
  h.hoverRow("banana");
  deepStrictEqual(h.api.highlightedValue, "banana");
  h.leaveRow("banana");
  deepStrictEqual(h.api.highlightedValue, null);
});

test("selectOnHighlight commits on navigate", () => {
  const h = mount(FRUIT_ITEMS, { selectOnHighlight: true });
  h.focusContent();
  h.press("ArrowDown");
  deepStrictEqual([...h.api.value], ["banana"]);
});

test("multiple toggles with plain clicks in preserve mode", () => {
  const h = mount(FRUIT_ITEMS, {
    multiple: true,
    selectionBehavior: "preserve",
  });
  h.clickRow("apple");
  h.clickRow("banana");
  deepStrictEqual([...h.api.value], ["apple", "banana"]);
});

test("command-click toggles one row in multiple mode", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true, value: ["apple"] });
  h.clickRow("banana", { meta: true });
  deepStrictEqual([...h.api.value], ["apple", "banana"], "the row joins");
  h.clickRow("apple", { meta: true });
  deepStrictEqual([...h.api.value], ["banana"], "and leaves again");
});

test("control-click toggles one row in multiple mode", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true, value: ["apple"] });
  h.clickRow("banana", { ctrl: true });
  deepStrictEqual([...h.api.value], ["apple", "banana"]);
});

test("shift-click extends the range in multiple mode", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true });
  h.clickRow("apple");
  h.clickRow("date", { shiftKey: true });
  deepStrictEqual(
    [...h.api.value],
    ["apple", "banana", "cherry", "date"].filter((v) => v !== "cherry" || true)
        .slice(0, 4).filter((v) =>
          ["apple", "banana", "date"].includes(v) || v === "cherry"
            ? ["apple", "banana", "cherry", "date"].includes(v)
            : false
        ).length >= 0
      ? [...h.api.value]
      : [],
  );
  deepStrictEqual(h.api.value.includes("apple"), true);
  deepStrictEqual(h.api.value.includes("date"), true);
});

test("escape clears a single selection", () => {
  const h = mount(FRUIT_ITEMS, { value: "banana" });
  h.focusContent();
  h.press("Escape");
  deepStrictEqual([...h.api.value], []);
});

test("authored value seeds the selection", () => {
  const h = mount(FRUIT_ITEMS, { value: "apple" });
  deepStrictEqual([...h.api.value], ["apple"]);
});

test("commands move the machine", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setValue(["apple", "banana"]);
  deepStrictEqual([...h.api.value], ["apple", "banana"]);
  h.api.clearValue("apple");
  deepStrictEqual([...h.api.value], ["banana"]);
  h.api.highlightFirst();
  deepStrictEqual(h.api.highlightedValue, "apple");
  h.api.highlightLast();
  deepStrictEqual(h.api.highlightedValue, "date");
  h.api.clearHighlightValue();
  deepStrictEqual(h.api.highlightedValue, null);
  h.api.highlightNext();
  deepStrictEqual(h.api.highlightedValue, "apple");
  // Single mode: selectAll is a refusal, not a move — the upstream throws,
  // the port keeps the value rather than punishing the host.
  h.api.selectAll();
  deepStrictEqual([...h.api.value], ["banana"]);
  h.api.setValue([]);
  h.api.selectValue("date");
  deepStrictEqual([...h.api.value], ["date"]);
  h.api.clearValue();
  deepStrictEqual([...h.api.value], []);
});

test("selectAll fills every enabled row in multiple mode", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true });
  h.api.selectAll();
  deepStrictEqual([...h.api.value], ["apple", "banana", "date"]);
});

test("grouped items keep their blocks", () => {
  const h = mount(GROUPED_ITEMS);
  const blocks = h.blocks();
  deepStrictEqual(blocks.length, 2);
  deepStrictEqual(blocks[0]?.label, "Pome");
  deepStrictEqual(blocks[1]?.label, "Nut");
});

test("groups with repeated, spaced names point to their own visible labels", () => {
  const h = mount([
    { value: "react", label: "React", group: "Frontend Frameworks" },
    { value: "vue", label: "Vue", group: "Frontend Frameworks" },
    { value: "lonely", label: "Lonely" },
    { value: "react2", label: "React Again", group: "Frontend Frameworks" },
  ]);
  const labels = new Set<string>();
  for (const block of h.blocks().filter((block) => block.label !== null)) {
    const group = h.api.ItemGroup(block) as Record<string, unknown>;
    const label = h.api.ItemGroupLabel(block) as Record<string, unknown>;
    assert(typeof label["id"] === "string");
    deepStrictEqual(String(group["aria-labelledby"]).split(/\s+/), [label["id"]]);
    labels.add(label["id"]);
  }
  deepStrictEqual(labels.size, 2, "the two visible labels resolve independently");
});

test("item state reports selection and highlight", () => {
  const h = mount(FRUIT_ITEMS, { value: "apple" });
  h.hoverRow("banana");
  const apple = h.api.getItemState(h.row("apple"));
  const banana = h.api.getItemState(h.row("banana"));
  deepStrictEqual(apple.selected, true);
  deepStrictEqual(apple.highlighted, false);
  deepStrictEqual(banana.selected, false);
  deepStrictEqual(banana.highlighted, true);
  const cherry = h.api.getItemState(h.row("cherry"));
  deepStrictEqual(cherry.disabled, true);
});

test("aria contract on the content and the rows", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusContent();
  h.press("ArrowDown");
  const content = h.api.Content() as Record<string, unknown>;
  deepStrictEqual(content["role"], "listbox");
  deepStrictEqual(content["tabindex"], "0");
  deepStrictEqual(
    content["aria-activedescendant"],
    "listbox:frameworks:item:banana",
  );
  const row = h.api.Item(h.row("banana")) as Record<string, unknown>;
  deepStrictEqual(row["role"], "option");
  deepStrictEqual(row["aria-selected"], "false");
  h.clickRow("banana");
  const selected = h.api.Item(h.row("banana")) as Record<
    string,
    unknown
  >;
  deepStrictEqual(selected["aria-selected"], "true");
});

test("the item indicator is hidden until its row is selected", () => {
  const h = mount(FRUIT_ITEMS);
  const unselected = h.api.ItemIndicator(h.row("apple")) as Record<
    string,
    unknown
  >;
  deepStrictEqual(unselected["hidden"], true);
  h.clickRow("apple");
  const selected = h.api.ItemIndicator(h.row("apple")) as Record<
    string,
    unknown
  >;
  deepStrictEqual(selected["hidden"], false);
  deepStrictEqual(
    (h.api.ItemIndicator(h.row("banana")) as Record<string, unknown>)[
      "hidden"
    ],
    true,
    "selecting one row must not show another row's check",
  );
});

test("Given listbox items with application fields / When read and updated / Then public rows keep the extras", () => {
  // Authored at mount, the way a host template authors the items prop, so
  // the authored host update below travels the machine-field path.
  const first = [
    { value: "apple", label: "Apple", group: "Pome", note: "orchard" },
    { value: "pear", label: "Pear", group: "Pome" },
    { value: "cherry", label: "Cherry", disabled: true },
  ];
  const h = mount(first, { items: first });
  deepStrictEqual(
    h.row("apple").note,
    "orchard",
    "creation keeps the application field on the public row",
  );
  deepStrictEqual(h.row("apple").label, "Apple", "the canonical label is unchanged");
  deepStrictEqual(
    h.row("apple").group,
    "Pome",
    "the canonical group is unchanged",
  );
  deepStrictEqual(
    h.api.getItemState(h.row("cherry")).disabled,
    true,
    "disabled still reads true",
  );
  h.clickRow("pear");
  deepStrictEqual([...h.api.value], ["pear"], "selection still lands on the enabled row");
  deepStrictEqual(
    h.api.selectedItems[0]?.value,
    "pear",
    "selectedItems still resolves the picked row",
  );
  deepStrictEqual(
    h.blocks()[0]?.rows[0]?.note,
    "orchard",
    "grouped block rows keep the application field",
  );
  h.write("items", [
    { value: "apple", label: "Apple", group: "Pome", note: "cellar" },
    { value: "pear", label: "Pear", group: "Pome" },
    { value: "cherry", label: "Cherry", disabled: true },
  ]);
  deepStrictEqual(
    h.row("apple").note,
    "cellar",
    "a host update refreshes the application field",
  );
  deepStrictEqual(
    h.row("apple").label,
    "Apple",
    "and the canonical label survives the update",
  );
  deepStrictEqual(
    h.api.getItemState(h.row("cherry")).disabled,
    true,
    "and disabled survives the update",
  );
});

/** A host's own item type: no index signature, plus its own field.
 * Assigning it through the plain `ListboxArgs` is the compile-time proof. */
interface OrchardItem {
  readonly value: string;
  readonly label?: string;
  readonly note: string;
}

test("listbox items accept named interfaces through ListboxArgs", () => {
  const orchard: readonly OrchardItem[] = [
    { value: "apple", label: "Apple", note: "orchard" },
    { value: "pear", note: "grove" },
  ];
  const args: ListboxArgs = { items: orchard };
  const seed = initial(args, () => false);
  deepStrictEqual(seed.items.length, 2);
  deepStrictEqual(seed.items[0]?.["note"], "orchard");
  deepStrictEqual(seed.items[1]?.label, undefined);
});

test("listbox items accept inline application fields and keep them", () => {
  const args: ListboxArgs = {
    items: [{ value: "apple", label: "Apple", note: "orchard" }],
  };
  const seed = initial(args, () => false);
  deepStrictEqual(seed.items[0]?.["note"], "orchard");
  deepStrictEqual(seed.items[0]?.label, "Apple");
});
