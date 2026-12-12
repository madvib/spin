import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "@spinjs/components/runtime";
import type { DragDelta, DragPress } from "@spinjs/components/actions";
import { slider } from "./slider.presentation.ts";
const createSliderBridge = slider.createBridge;
import type { SliderApi } from "./slider.presentation.ts";
import type {
  SliderFocusChange,
  SliderValueChange,
  SliderValueChangeEnd,
} from "./slider.events.ts";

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
 * The track rect is faked on the node a press lands on: a 400px track
 * starting at x=10, so clientX maps linearly to 0..100.
 */
function trackNode(): Element {
  return {
    getBoundingClientRect: () => ({
      left: 10,
      right: 410,
      width: 400,
      top: 0,
      bottom: 20,
      height: 20,
    }),
  } as unknown as Element;
}

const thumbBox = (): DOMRect =>
  ({
    left: 100,
    right: 120,
    width: 20,
    top: 0,
    bottom: 20,
    height: 20,
  }) as DOMRect;

/** The gesture's press: the point, the pointer, and what it landed on. */
const press = (clientX: number, clientY = 10): DragPress => ({
  altKey: false,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  x: clientX,
  y: clientY,
  pointerId: 1,
  pressure: 0.5,
  target: trackNode(),
  rect: null,
  direction: "ltr",
});

/** The gesture's move: where the pointer is, and the delta from the press. */
const move = (
  clientX: number,
  clientY: number,
  fromX: number,
  fromY: number,
): DragDelta => ({
  ...press(clientX, clientY),
  dx: clientX - fromX,
  dy: clientY - fromY,
});

/**
 * The drag param a handle's bag carries. The runtime arms the gesture only
 * while the param is enabled, so the press helper honors that.
 */
const dragParam = (
  bag: Record<string, unknown>,
): {
  enabled?: boolean;
  onStart?: (press: DragPress) => void;
  onMove?: (delta: DragDelta) => void;
  onEnd?: (end: { readonly cancelled: boolean }) => void;
} => (bag["use:drag"] ?? {}) as never;

/** A press on a handle: the gesture arms only while it is enabled. */
const pressHandle = (bag: Record<string, unknown>, at: DragPress): void => {
  const param = dragParam(bag);
  if (param.enabled === false) return;
  param.onStart?.(at);
};

function keydown(key: string, shift = false): KeyboardEvent {
  const made: Record<string, unknown> = {
    key,
    shiftKey: shift,
    isComposing: false,
    keyCode: 0,
    defaultPrevented: false,
  };
  made["preventDefault"] = (): void => {
    made["defaultPrevented"] = true;
  };
  made["stopPropagation"] = (): void => {};
  return made as unknown as KeyboardEvent;
}

interface Harness {
  readonly api: SliderApi;
  readonly root: Element;
  readonly events: {
    readonly valueChange: SliderValueChange[];
    readonly valueChangeEnd: SliderValueChangeEnd[];
    readonly focusChange: SliderFocusChange[];
  };
  write(name: string, value: unknown): void;
}

/** Props are signals, exactly as the element's prop store makes them, so a host
 * write re-runs the bridge's controlled-channel effect. A prop passed in
 * `overrides` is AUTHORED, which is the element's `@@authored` predicate. */
function mount(overrides: Readonly<Record<string, unknown>> = {}): Harness {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const events = {
    valueChange: [] as SliderValueChange[],
    valueChangeEnd: [] as SliderValueChangeEnd[],
    focusChange: [] as SliderFocusChange[],
  };
  const values: Record<string, WriteSignal> = {};
  const authoredKeys = new Set(Object.keys(overrides));
  const write = (name: string, value: unknown): void => {
    const source = values[name];
    if (source === undefined) values[name] = signal<unknown>(value);
    else source(value);
  };
  for (const [name, value] of Object.entries(overrides)) write(name, value);
  write("onValueChange", (details: SliderValueChange) =>
    events.valueChange.push(details),
  );
  write("onValueChangeEnd", (details: SliderValueChangeEnd) =>
    events.valueChangeEnd.push(details),
  );
  write("onFocusChange", (details: SliderFocusChange) =>
    events.focusChange.push(details),
  );
  // The control handler measures against the live track node; linkedom
  // cannot serve getElementById for this tree, so the track rect is pinned
  // here under the id the connect reads.
  const realDocument = globalThis.document as Document;
  const holder = realDocument.createElement("div");
  holder.id = "slider:volume:track";
  const rect = {
    left: 10,
    right: 410,
    width: 400,
    top: 0,
    bottom: 20,
    height: 20,
  };
  holder.getBoundingClientRect = () => ({ ...rect }) as DOMRect;
  realDocument.body.appendChild(holder);
  const bridge = createSliderBridge(
    () => {
      const record: Record<string, unknown> = {};
      for (const [name, source] of Object.entries(values)) {
        record[name] = source();
      }
      record["@@authored"] = (name: string): boolean => authoredKeys.has(name);
      return record;
    },
    () => root,
    "volume",
  );
  return { api: bridge.api, root, events, write };
}

function thumb(api: SliderApi, index: number): Record<string, unknown> {
  return api.Thumb(index);
}

test("the thumb bag forbids native drag with a boolean false", () => {
  // Regression: the bag carried the string "false", which the spread
  // writes through the reflected draggable IDL property — ToBoolean
  // makes any non-empty string true, so a real pointer drag started a
  // native HTML5 drag (ghost thumb, no-drop cursor) instead of moving
  // the value. The bag must carry boolean false.
  const { api } = mount({ value: [50] });
  const bag = thumb(api, 0);
  assert.equal(bag["draggable"], false);
  assert.equal(bag["role"], "slider");
  assert.equal(bag["tabindex"], "0");
});

test("a track press jumps the thumb and the release commits", () => {
  const { api, events } = mount();
  deepStrictEqual(api.value, [0]);
  const control = api.Control();
  pressHandle(control, press(210));
  // x=210 on a 10..410 track: 50% -> 50.
  deepStrictEqual(api.value, [50]);
  assert(api.dragging);
  dragParam(control).onMove?.(move(310, 10, 210, 10));
  deepStrictEqual(api.value, [75]);
  dragParam(control).onEnd?.({ cancelled: false });
  assert(!api.dragging);
  assert(api.focused);
  deepStrictEqual(events.valueChangeEnd.length, 1);
  deepStrictEqual(events.valueChangeEnd[0]?.value, [75]);
});

test("a thumb press drags that thumb by its own box", () => {
  const { api, events } = mount({ defaultValue: [50] });
  const bag = thumb(api, 0);
  // The thumb's own box: the grab offset is measured against its midpoint.
  pressHandle(bag, { ...press(110), rect: thumbBox() });
  assert(api.dragging);
  deepStrictEqual(api.value, [50], "the press itself does not move the value");
  dragParam(bag).onMove?.(move(310, 10, 110, 10));
  deepStrictEqual(api.value, [75]);
  dragParam(bag).onEnd?.({ cancelled: false });
  assert(!api.dragging);
  assert(api.focused);
  deepStrictEqual(events.valueChangeEnd.length, 1);
  deepStrictEqual(events.valueChangeEnd[0]?.value, [75]);
});

test("the api's state names the machine's mode", () => {
  const { api } = mount();
  deepStrictEqual(api.state, "idle", "the slider starts idle");
  handler<() => void>(thumb(api, 0), "onFocus")();
  deepStrictEqual(api.state, "focus", "the focus moves the mode");
});

test("slider part classes follow focus, drag, and disabled variants", () => {
  const { api } = mount();
  const thumbStyle = {
    base: "h-4 w-4",
    focused: "ring-2",
    dragging: "scale-110",
    disabled: "opacity-50",
  };
  deepStrictEqual(
    api.ValueText({ base: "type-code", focused: "text-primary" })["class"],
    "type-code",
  );
  deepStrictEqual(api.Thumb(0, thumbStyle)["class"], "h-4 w-4");

  handler<() => void>(thumb(api, 0), "onFocus")();
  deepStrictEqual(
    api.ValueText({ base: "type-code", focused: "text-primary" })["class"],
    "type-code text-primary",
  );
  deepStrictEqual(api.Thumb(0, thumbStyle)["class"], "h-4 w-4 ring-2");

  pressHandle(thumb(api, 0), press(110));
  deepStrictEqual(api.Thumb(0, thumbStyle)["class"], "h-4 w-4 scale-110");
  dragParam(thumb(api, 0)).onEnd?.({ cancelled: false });
  deepStrictEqual(api.Thumb(0, thumbStyle)["class"], "h-4 w-4 ring-2");

  const disabled = mount({ disabled: true });
  deepStrictEqual(
    disabled.api.Thumb(0, thumbStyle)["class"],
    "h-4 w-4 opacity-50",
  );
});

test("arrows step the focused thumb and Home/End jump", () => {
  const { api } = mount();
  handler<() => void>(thumb(api, 0), "onFocus")();
  handler<(e: KeyboardEvent) => void>(
    thumb(api, 0),
    "onKeydown",
  )(keydown("ArrowRight"));
  deepStrictEqual(api.value, [1]);
  handler<(e: KeyboardEvent) => void>(
    thumb(api, 0),
    "onKeydown",
  )(keydown("End"));
  deepStrictEqual(api.value, [100]);
  handler<(e: KeyboardEvent) => void>(
    thumb(api, 0),
    "onKeydown",
  )(keydown("Home"));
  deepStrictEqual(api.value, [0]);
});

test("arrows refuse without focus", () => {
  const { api, events } = mount();
  handler<(e: KeyboardEvent) => void>(
    thumb(api, 0),
    "onKeydown",
  )(keydown("ArrowRight"));
  deepStrictEqual(api.value, [0]);
  deepStrictEqual(events.valueChange.length, 0);
});

test("a disabled slider refuses presses and keys", () => {
  const { api, events } = mount({ disabled: true });
  const control = api.Control();
  deepStrictEqual(dragParam(control).enabled, false);
  pressHandle(control, press(210));
  deepStrictEqual(api.value, [0]);
  handler<(e: KeyboardEvent) => void>(
    thumb(api, 0),
    "onKeydown",
  )(keydown("ArrowRight"));
  deepStrictEqual(api.value, [0]);
  deepStrictEqual(events.valueChange.length, 0);
});

test("setValue constrains to the step grid", () => {
  const { api } = mount();
  api.setValue([33.7]);
  // Step 1: snaps to 34.
  deepStrictEqual(api.value, [34]);
});

test("range thumbs keep their order and collide by clamping", () => {
  const { api } = mount({ defaultValue: [20, 80] });
  deepStrictEqual(api.value, [20, 80]);
  // "none" still clamps to the neighbor's window: thumb 0 cannot pass 80.
  api.setThumbValue(0, 90);
  deepStrictEqual(api.value, [80, 80]);
  api.setThumbValue(1, 10);
  deepStrictEqual(api.value, [80, 80]);
});

test("authored value seeds the slider and a host write moves it", () => {
  const { api, events, write } = mount({ value: [30] });
  deepStrictEqual(api.value, [30]);
  deepStrictEqual(events.valueChange.length, 0);
  write("value", [60]);
  deepStrictEqual(api.value, [60]);
  deepStrictEqual(events.valueChange.length, 1);
});

test("increment and decrement commands step the thumb", () => {
  const { api } = mount({ defaultValue: [10] });
  api.increment(0);
  deepStrictEqual(api.value, [11]);
  api.decrement(0);
  api.decrement(0);
  deepStrictEqual(api.value, [9]);
});

test("thumb percents feed the geometry channel", () => {
  const { api } = mount({ defaultValue: [25] });
  deepStrictEqual(api.getThumbPercent(0), 25);
  const bag = thumb(api, 0);
  const style = bag["style"] as Record<string, unknown>;
  deepStrictEqual(style["insetInlineStart"], "25%");
});

test("shift+arrow moves by the parsed large step, not the raw prop", () => {
  const { api } = mount({ defaultValue: [50] });
  handler<() => void>(thumb(api, 0), "onFocus")();
  handler<(e: KeyboardEvent) => void>(
    thumb(api, 0),
    "onKeydown",
  )(keydown("ArrowRight", true));
  deepStrictEqual(api.value, [60], "largeStep defaults to 10x step");
});
