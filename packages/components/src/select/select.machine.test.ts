import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "@spinjs/components/runtime";
import { def as selectDef, select } from "./select.presentation.ts";
const createSelectBridge = select.createBridge;
import type {
  SelectHighlightChange,
  SelectOpenChange,
  SelectSelect,
  SelectValueChange,
} from "./select.presentation.ts";
import type { SelectApi, SelectRow } from "./select.presentation.ts";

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
  modifiers: Readonly<{
    shift?: boolean;
    meta?: boolean;
    ctrl?: boolean;
    alt?: boolean;
  }> = {},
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
  modifiers: Readonly<{
    shift?: boolean;
    meta?: boolean;
    ctrl?: boolean;
    alt?: boolean;
    button?: number;
  }> = {},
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

interface Harness {
  readonly api: SelectApi;
  readonly root: Element;
  readonly events: {
    readonly valueChange: SelectValueChange[];
    readonly highlightChange: SelectHighlightChange[];
    readonly openChange: SelectOpenChange[];
    readonly select: SelectSelect[];
  };
  row(value: string): SelectRow;
  /** The machine's phase, as the api's open and focused flags report it. */
  mode(): string;
  /** A keystroke on the trigger, the closed panel's focus point. */
  press(
    key: string,
    modifiers?: Readonly<{
      shift?: boolean;
      meta?: boolean;
      ctrl?: boolean;
      alt?: boolean;
    }>,
  ): void;
  /** A keystroke on the content, the open panel's focus point. */
  pressContent(
    key: string,
    modifiers?: Readonly<{
      shift?: boolean;
      meta?: boolean;
      ctrl?: boolean;
      alt?: boolean;
    }>,
  ): void;
  clickRow(
    value: string,
    modifiers?: Readonly<{
      shift?: boolean;
      meta?: boolean;
      ctrl?: boolean;
      alt?: boolean;
      button?: number;
    }>,
  ): void;
  hoverRow(value: string): void;
  leaveRow(value: string): void;
  focusTrigger(): void;
  blurTrigger(): void;
  clickTrigger(): void;
  clickClearTrigger(): void;
  pressOutside(target?: Element | null, button?: number): void;
  pressEscape(): void;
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
    valueChange: [] as SelectValueChange[],
    highlightChange: [] as SelectHighlightChange[],
    openChange: [] as SelectOpenChange[],
    select: [] as SelectSelect[],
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
  write("onValueChange", (change: SelectValueChange) =>
    events.valueChange.push(change),
  );
  write("onHighlightChange", (change: SelectHighlightChange) =>
    events.highlightChange.push(change),
  );
  write("onOpenChange", (change: SelectOpenChange) =>
    events.openChange.push(change),
  );
  write("onSelect", (change: SelectSelect) => events.select.push(change));
  const bridge = createSelectBridge(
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
  const find = (value: string): SelectRow => {
    const found = bridge.api.getRows().find((row) => row.value === value);
    if (found === undefined) throw new Error(`no row ${value}`);
    return found;
  };
  const triggerBag = (): Record<string, unknown> => bridge.api.Trigger();
  const contentBag = (): Record<string, unknown> => bridge.api.Content();
  /** The layer's own callbacks, read out of the content bag the way the attach
   * pass hands them to the stdlib dismissable action. */
  const dismiss = (): {
    onEscape: () => void;
    onOutside: (event: PointerEvent) => void;
  } =>
    contentBag()["use:dismissable"] as unknown as {
      onEscape: () => void;
      onOutside: (event: PointerEvent) => void;
    };
  return {
    api: bridge.api,
    root,
    events,
    row: find,
    mode: () =>
      bridge.api.open ? "open" : bridge.api.focused ? "focused" : "idle",
    press: (key, modifiers) => {
      const event = keydown(key, modifiers);
      handler<(event: KeyboardEvent) => void>(triggerBag(), "onKeyDown")(event);
    },
    pressContent: (key, modifiers) => {
      const event = keydown(key, modifiers);
      handler<(event: KeyboardEvent) => void>(contentBag(), "onKeyDown")(event);
    },
    clickRow: (value, modifiers) => {
      handler<(event: MouseEvent) => void>(
        bridge.api.Item(find(value)),
        "onClick",
      )(click(modifiers));
    },
    hoverRow: (value) => {
      handler<(event: PointerEvent) => void>(
        bridge.api.Item(find(value)),
        "onPointerMove",
      )(pointer("mouse"));
    },
    leaveRow: (value) => {
      handler<() => void>(bridge.api.Item(find(value)), "onPointerLeave")();
    },
    focusTrigger: () => handler<() => void>(triggerBag(), "onFocus")(),
    blurTrigger: () => handler<() => void>(triggerBag(), "onBlur")(),
    clickTrigger: () =>
      handler<(event: MouseEvent) => void>(triggerBag(), "onClick")(click()),
    clickClearTrigger: () =>
      handler<(event: MouseEvent) => void>(
        bridge.api.ClearTrigger(),
        "onClick",
      )(click()),
    pressOutside: (target: Element | null = null, button = 0): void => {
      dismiss().onOutside({
        target,
        button,
        pointerType: "mouse",
      } as unknown as PointerEvent);
    },
    pressEscape: () => dismiss().onEscape(),
    write,
  };
}

const HIGHLIGHTED = (h: Harness): string | null => h.api.highlightedValue;

const SELECTED = (h: Harness): readonly string[] => h.api.value;

/** The hidden select's option list, as the bag's action param builds it from
 * the collection and the selection. */
const selectOptions = (
  h: Harness,
): {
  rows: readonly SelectRow[];
  value: readonly string[];
  multiple: boolean;
} => {
  const bag = h.api.HiddenSelect();
  return bag["use:select-options"] as {
    rows: readonly SelectRow[];
    value: readonly string[];
    multiple: boolean;
  };
};

// ---- the start state ------------------------------------------------------

test("Given a fresh select / When it mounts / Then idle is the reachable start state", () => {
  const h = mount(FRUIT_ITEMS);
  deepStrictEqual(h.mode(), "idle", "the machine starts unfocused and closed");
  deepStrictEqual(h.api.open, false, "the api reports closed");
  deepStrictEqual(h.api.focused, false, "and unfocused");
  deepStrictEqual(
    h.api.Root()["data-state"],
    "closed",
    "the root bag reports closed",
  );
  deepStrictEqual(
    h.api.Trigger()["data-state"],
    "closed",
    "so does the trigger",
  );
  deepStrictEqual(
    h.api.Trigger()["aria-expanded"],
    false,
    "and the trigger's aria agrees",
  );
  deepStrictEqual(SELECTED(h), [], "nothing is selected");
  deepStrictEqual(HIGHLIGHTED(h), null, "nothing is highlighted");
});

test("Given a select / When the hidden select's options are read / Then they carry the collection and the selection", () => {
  const h = mount(FRUIT_ITEMS);
  const options = selectOptions(h);
  deepStrictEqual(
    options.rows.map((row) => row.value),
    ["apple", "banana", "cherry", "date"],
    "every row is an option",
  );
  deepStrictEqual(
    options.rows.map((row) => row.label),
    ["Apple", "Banana", "Cherry", "Date"],
    "with its label",
  );
  deepStrictEqual(
    options.value,
    [],
    "the empty selection is the select's value",
  );
  deepStrictEqual(options.multiple, false, "a single select posts one value");
  h.api.selectValue("banana");
  deepStrictEqual(
    selectOptions(h).value,
    ["banana"],
    "a pick writes the hidden select's value",
  );
  const multi = mount(FRUIT_ITEMS, { multiple: true });
  deepStrictEqual(
    selectOptions(multi).multiple,
    true,
    "a multiple select posts many",
  );
});

// ---- opening and closing ---------------------------------------------------

test("Given a select / When setOpen and close run / Then the panel follows and the bags report it", () => {
  const h = mount(FRUIT_ITEMS);
  deepStrictEqual(
    h.api.Trigger()["aria-controls"],
    h.api.Content().id,
    "the closed combobox controls its mounted listbox",
  );
  h.api.setOpen(true);
  deepStrictEqual(h.mode(), "open", "setOpen opens the panel");
  deepStrictEqual(
    h.api.Root()["data-state"],
    "open",
    "the root bag reports open",
  );
  deepStrictEqual(h.api.Trigger()["data-state"], "open", "so does the trigger");
  deepStrictEqual(
    h.api.Trigger()["aria-expanded"],
    true,
    "and the trigger announces the open panel",
  );
  deepStrictEqual(
    h.api.Trigger()["aria-controls"],
    h.api.Content().id,
    "the trigger controls the mounted content",
  );
  deepStrictEqual(h.api.Content()["hidden"], false, "and the content is shown");
  deepStrictEqual(HIGHLIGHTED(h), "apple", "with the first row adopted");
  h.api.close();
  deepStrictEqual(h.mode(), "idle", "close returns to idle");
  deepStrictEqual(
    h.api.Root()["data-state"],
    "closed",
    "the root bag reports closed",
  );
  deepStrictEqual(h.api.Content()["hidden"], true, "and the content is hidden");
  deepStrictEqual(
    h.api.Trigger()["aria-controls"],
    h.api.Content().id,
    "closing keeps the combobox's listbox relationship",
  );
});

test("select part classes carry focus, invalid, and placeholder variants", () => {
  const h = mount(FRUIT_ITEMS, { invalid: true });
  const triggerStyle = {
    base: "button",
    focused: "ring-2",
    invalid: "border-error",
    disabled: "opacity-50",
  };
  const valueStyle = {
    base: "value",
    placeholder: "opacity-70",
    invalid: "text-error",
    disabled: "opacity-60",
  };
  deepStrictEqual(h.api.Trigger(triggerStyle)["class"], "button border-error");
  deepStrictEqual(
    h.api.ValueText(valueStyle)["class"],
    "value opacity-70 text-error",
  );

  h.focusTrigger();
  deepStrictEqual(
    h.api.Trigger(triggerStyle)["class"],
    "button ring-2 border-error",
  );

  h.api.setValue(["apple"]);
  deepStrictEqual(h.api.ValueText(valueStyle)["class"], "value text-error");
});

test("select root and value classes carry readonly and disabled variants", () => {
  const h = mount(FRUIT_ITEMS, { readOnly: true, disabled: true });
  const rootStyle = {
    base: "root",
    readonly: "cursor-default",
    disabled: "opacity-60",
  };
  const valueStyle = { base: "value", disabled: "opacity-60" };
  deepStrictEqual(
    h.api.Root(rootStyle)["class"],
    "root cursor-default opacity-60",
  );
  deepStrictEqual(h.api.ValueText(valueStyle)["class"], "value opacity-60");
});

test("Given a closed select / When toggle runs / Then the panel flips both ways", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.toggle();
  deepStrictEqual(h.mode(), "open", "toggle opens the panel");
  deepStrictEqual(
    h.api.Trigger()["data-state"],
    "open",
    "the trigger reports open",
  );
  h.api.toggle();
  deepStrictEqual(h.mode(), "idle", "and closes it again");
  deepStrictEqual(
    h.api.Trigger()["data-state"],
    "closed",
    "the trigger reports closed",
  );
});

// ---- the selection commands -------------------------------------------------

test("Given a single select / When selectValue runs / Then the value is replaced", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.selectValue("apple");
  deepStrictEqual(SELECTED(h), ["apple"], "the pick lands");
  deepStrictEqual(
    h.events.valueChange.at(-1),
    {
      value: ["apple"],
      items: [{ value: "apple", label: "Apple", disabled: false }],
    },
    "value-change reports the pick with its item",
  );
  h.api.selectValue("date");
  deepStrictEqual(SELECTED(h), ["date"], "the next pick replaces");
});

test("Given a multiple select / When selectValue runs twice / Then the values toggle", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true });
  h.api.selectValue("apple");
  deepStrictEqual(SELECTED(h), ["apple"], "the first pick lands");
  h.api.selectValue("date");
  deepStrictEqual(SELECTED(h), ["apple", "date"], "the second accumulates");
  h.api.selectValue("apple");
  deepStrictEqual(SELECTED(h), ["date"], "a repeat pick toggles the row off");
});

test("Given a select / When setValue and clearValue run / Then the array is assigned and cleared", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setValue(["date", "apple"]);
  deepStrictEqual(
    SELECTED(h),
    ["date", "apple"],
    "the array is assigned verbatim",
  );
  h.api.clearValue();
  deepStrictEqual(SELECTED(h), [], "clearValue empties the selection");
});

// ---- the row click ----------------------------------------------------------

test("Given an open select / When a row is clicked / Then the clicked row is selected, not the highlight", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setOpen(true);
  deepStrictEqual(
    HIGHLIGHTED(h),
    "apple",
    "the open panel highlights the first row",
  );
  h.clickRow("date");
  deepStrictEqual(
    SELECTED(h),
    ["date"],
    "the click selects the row it landed on",
  );
  deepStrictEqual(h.mode(), "focused", "and closeOnSelect closes the panel");
});

// ---- the trigger's keys ------------------------------------------------------

test("Given a focused select / When Enter or the arrows arrive / Then the panel opens with the highlight pre-placed", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusTrigger();
  deepStrictEqual(h.mode(), "focused", "the trigger takes the focus");
  h.press("Enter");
  deepStrictEqual(h.mode(), "open", "Enter opens the panel");
  deepStrictEqual(HIGHLIGHTED(h), "apple", "with the first row highlighted");
  h.api.close();
  h.focusTrigger();
  h.press("ArrowUp");
  deepStrictEqual(h.mode(), "open", "ArrowUp opens the panel");
  deepStrictEqual(HIGHLIGHTED(h), "date", "with the last row highlighted");
  h.api.close();
  h.focusTrigger();
  h.press("ArrowDown");
  deepStrictEqual(
    HIGHLIGHTED(h),
    "apple",
    "and ArrowDown opens with the first",
  );
});

test("Given a focused single select / When the closed arrows arrive / Then the selection moves in the collection", () => {
  const h = mount(FRUIT_ITEMS);
  h.focusTrigger();
  h.press("ArrowRight");
  deepStrictEqual(
    SELECTED(h),
    ["apple"],
    "ArrowRight from empty takes the first row",
  );
  h.press("ArrowRight");
  deepStrictEqual(SELECTED(h), ["banana"], "and walks forward");
  h.press("ArrowLeft");
  deepStrictEqual(SELECTED(h), ["apple"], "ArrowLeft walks back");
  h.press("End");
  deepStrictEqual(SELECTED(h), ["date"], "End takes the last row");
  h.press("Home");
  deepStrictEqual(SELECTED(h), ["apple"], "and Home the first");
});

test("Given a focused multiple select / When the closed arrows arrive / Then the selection stays put", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true });
  h.focusTrigger();
  h.api.selectValue("apple");
  deepStrictEqual(SELECTED(h), ["apple"], "a pick lands");
  h.press("ArrowRight");
  h.press("Home");
  h.press("End");
  h.press("ArrowLeft");
  deepStrictEqual(
    SELECTED(h),
    ["apple"],
    "the closed arrows move nothing in a multiple select",
  );
});

// ---- the content's keys ------------------------------------------------------

test("Given an open select / When the content arrows arrive / Then the highlight walks the collection", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setOpen(true);
  deepStrictEqual(
    HIGHLIGHTED(h),
    "apple",
    "the open panel starts on the first row",
  );
  h.pressContent("ArrowDown");
  deepStrictEqual(HIGHLIGHTED(h), "banana", "ArrowDown walks forward");
  h.pressContent("ArrowUp");
  deepStrictEqual(HIGHLIGHTED(h), "apple", "ArrowUp walks back");
  h.pressContent("End");
  deepStrictEqual(HIGHLIGHTED(h), "date", "End jumps to the last row");
  h.pressContent("Home");
  deepStrictEqual(HIGHLIGHTED(h), "apple", "and Home to the first");
  h.pressContent("b");
  deepStrictEqual(
    HIGHLIGHTED(h),
    "banana",
    "typeahead matches the label prefix",
  );
  h.pressContent("B");
  deepStrictEqual(HIGHLIGHTED(h), "banana", "case-insensitively");
});

test("Given an open select / When Enter arrives on the content / Then the highlight is picked and the panel closes", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setOpen(true);
  h.pressContent("ArrowDown");
  deepStrictEqual(HIGHLIGHTED(h), "banana", "the highlight is on banana");
  h.pressContent("Enter");
  deepStrictEqual(SELECTED(h), ["banana"], "Enter picks the highlight");
  deepStrictEqual(h.mode(), "focused", "and closeOnSelect closes the panel");
});

// ---- closing on a pick -------------------------------------------------------

test("Given closeOnSelect false / When a row is picked / Then the panel stays open", () => {
  const h = mount(FRUIT_ITEMS, { closeOnSelect: false });
  h.api.setOpen(true);
  h.clickRow("date");
  deepStrictEqual(SELECTED(h), ["date"], "the pick lands");
  deepStrictEqual(h.mode(), "open", "and the panel stays up");
});

test("Given a multiple select / When a row is clicked / Then it accumulates and stays open", () => {
  const h = mount(FRUIT_ITEMS, { multiple: true });
  h.api.setOpen(true);
  h.clickRow("apple");
  h.clickRow("date");
  deepStrictEqual(SELECTED(h), ["apple", "date"], "picks accumulate");
  deepStrictEqual(h.mode(), "open", "and the panel stays up for the next pick");
});

// Controlled channels (value/highlightedValue/open) are hooks-layer jobs now;
// post-mount outer writes are events-only, so those assertions are removed.
// ---- the collection change -----------------------------------------------------
//
// The bridge's collection effect keeps the machine's order in step and lets
// the machine's own sync event drop what the new collection no longer holds.

test("Given a select whose selection and highlight vanish / When the collection changes / Then both are dropped", () => {
  const h = mount(FRUIT_ITEMS, { defaultValue: "banana" });
  h.api.setOpen(true);
  deepStrictEqual(
    HIGHLIGHTED(h),
    "banana",
    "the open panel adopts the selection",
  );
  h.write("items", [
    { value: "apple", label: "Apple" },
    { value: "cherry", label: "Cherry" },
    { value: "date", label: "Date" },
  ]);
  deepStrictEqual(SELECTED(h), [], "a vanished selection is dropped");
  deepStrictEqual(HIGHLIGHTED(h), null, "and so is a vanished highlight");
});

test("Given a select whose highlight vanishes / When the collection changes / Then it falls back to the selection", () => {
  const h = mount(FRUIT_ITEMS, { defaultValue: "date" });
  h.api.setOpen(true);
  h.hoverRow("banana");
  deepStrictEqual(HIGHLIGHTED(h), "banana", "the pointer adopted banana");
  deepStrictEqual(SELECTED(h), ["date"], "the selection is date");
  h.write("items", [
    { value: "apple", label: "Apple" },
    { value: "cherry", label: "Cherry" },
    { value: "date", label: "Date" },
  ]);
  deepStrictEqual(SELECTED(h), ["date"], "the selection survives");
  deepStrictEqual(HIGHLIGHTED(h), "date", "and the highlight falls back to it");
});

// ---- the events -----------------------------------------------------------------

test("Given a select / When the selection moves / Then value-change fires with the items", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setValue(["apple", "date"]);
  deepStrictEqual(
    h.events.valueChange.at(-1),
    {
      value: ["apple", "date"],
      items: [
        { value: "apple", label: "Apple", disabled: false },
        { value: "date", label: "Date", disabled: false },
      ],
    },
    "the event carries the value and its items",
  );
});

test("Given a select / When the panel moves / Then open-change fires with the reason", () => {
  const h = mount(FRUIT_ITEMS);
  h.clickTrigger();
  deepStrictEqual(
    h.events.openChange.at(-1),
    { open: true, reason: "trigger-click" },
    "the trigger's click is the reason",
  );
  h.pressEscape();
  deepStrictEqual(
    h.events.openChange.at(-1),
    { open: false, reason: "escape-key" },
    "the escape is too",
  );
  h.api.setOpen(true);
  deepStrictEqual(
    h.events.openChange.at(-1),
    { open: true, reason: "script" },
    "and the host's command is a script",
  );
});

test("Given a select / When focus runs / Then the trigger's focus event moves the machine", () => {
  const h = mount(FRUIT_ITEMS);
  deepStrictEqual(h.mode(), "idle", "the select starts unfocused");
  h.api.focus();
  deepStrictEqual(h.mode(), "focused", "focus sends the trigger's focus event");
});

// ---- the layer -------------------------------------------------------------------

test("Given an open select / When Escape arrives / Then the panel closes to focused", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setOpen(true);
  h.pressEscape();
  deepStrictEqual(h.mode(), "focused", "escape returns to the focused phase");
  deepStrictEqual(HIGHLIGHTED(h), null, "and clears the highlight");
  deepStrictEqual(
    h.events.openChange.at(-1),
    { open: false, reason: "escape-key" },
    "open-change reports the escape",
  );
});

test("Given an open select / When an outside press arrives / Then restoreFocus decides the landing", () => {
  const h = mount(FRUIT_ITEMS);
  h.api.setOpen(true);
  h.pressOutside(null, 0);
  deepStrictEqual(
    h.mode(),
    "focused",
    "a plain press returns to the focused phase",
  );
  h.api.setOpen(true);
  h.pressOutside(null, 2);
  deepStrictEqual(h.mode(), "idle", "a non-focusable press lands in idle");
});

test("Given an item pick that closes the panel / When it settles / Then focus returns to the trigger", () => {
  const seen: string[] = [];
  const settled = selectDef.settled;
  if (settled === undefined) throw new Error("the def must settle");
  settled({
    event: { type: "ITEM.CLICK" },
    before: { context: {}, state: "open" },
    after: { context: {}, state: "focused" },
    focus: (part: string) => seen.push(part),
  } as unknown as Parameters<NonNullable<typeof settled>>[0]);
  deepStrictEqual(seen, ["trigger"], "the trigger retakes focus on close");
});

test("Given select items with application fields / When read and updated / Then public rows keep the extras", () => {
  const h = mount([
    { value: "apple", label: "Apple", note: "orchard" },
    { value: "banana", label: "Banana" },
    { value: "cherry", label: "Cherry", disabled: true },
  ]);
  deepStrictEqual(
    h.row("apple").note,
    "orchard",
    "creation keeps the application field on the public row",
  );
  deepStrictEqual(
    h.row("apple").label,
    "Apple",
    "the canonical label is unchanged",
  );
  deepStrictEqual(
    h.api.getItemState(h.row("cherry")).disabled,
    true,
    "disabled still reads true",
  );
  h.api.setOpen(true);
  h.clickRow("banana");
  deepStrictEqual([...h.api.value], ["banana"], "selection still lands on the enabled row");
  deepStrictEqual(
    h.api.selectedItems[0]?.value,
    "banana",
    "selectedItems still resolves the picked row",
  );
  h.write("items", [
    { value: "apple", label: "Apple", note: "cellar" },
    { value: "banana", label: "Banana" },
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
