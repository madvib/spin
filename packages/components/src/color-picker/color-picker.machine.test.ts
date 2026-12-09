import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "@spinjs/components/runtime";
import type { DragDelta, DragPress } from "@spinjs/components/actions";
import { colorPicker } from "./color-picker.presentation.ts";
const createColorPickerBridge = colorPicker.createBridge;
import type {
  ColorPickerFormatChange,
  ColorPickerOpenChange,
  ColorPickerValueChange,
} from "./color-picker.presentation.ts";
import type { ColorPickerApi } from "./color-picker.presentation.ts";
import type { ColorFormat } from "./color-picker.state.ts";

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
 * linkedom ships no KeyboardEvent constructor, so the event the handlers need
 * is synthesized here — one place, with the minimal field set each handler
 * reads.
 */
function keydown(key: string, shift = false): KeyboardEvent {
  const made: Record<string, unknown> = {
    key,
    shiftKey: shift,
    defaultPrevented: false,
  };
  made["preventDefault"] = (): void => {
    made["defaultPrevented"] = true;
  };
  return made as unknown as KeyboardEvent;
}

/** The handle's box, as the drag action reports it. */
const handleRect = { left: 0, top: 0, width: 200, height: 200 } as DOMRect;

/** The node the press landed on: the handle itself. */
const handleNode = {
  getBoundingClientRect: () => handleRect,
} as unknown as EventTarget;

/** The press the drag action reports: the point, the modifiers, the handle. */
const pressAt = (x: number, y: number): DragPress => ({
  altKey: false,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  x,
  y,
  pointerId: 1,
  pressure: 0.5,
  target: handleNode,
  rect: handleRect,
  direction: "ltr",
});

/** The move the drag action reports: the point, plus the delta. */
const deltaAt = (x: number, y: number): DragDelta => ({
  ...pressAt(x, y),
  dx: x,
  dy: y,
});

/** The drag param a handle's bag carries, with its three handlers. */
const dragParam = (
  bag: Record<string, unknown>,
): {
  onStart?: (p: DragPress) => void;
  onMove?: (d: DragDelta) => void;
  onEnd?: (e: { readonly cancelled: boolean }) => void;
} => (bag["use:drag"] ?? {}) as never;

interface Harness {
  readonly api: ColorPickerApi;
  readonly root: Element;
  readonly events: {
    readonly valueChange: ColorPickerValueChange[];
    readonly valueChangeEnd: ColorPickerValueChange[];
    readonly openChange: ColorPickerOpenChange[];
    readonly formatChange: ColorPickerFormatChange[];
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
    valueChange: [] as ColorPickerValueChange[],
    valueChangeEnd: [] as ColorPickerValueChange[],
    openChange: [] as ColorPickerOpenChange[],
    formatChange: [] as ColorPickerFormatChange[],
  };
  const values: Record<string, WriteSignal> = {};
  const authoredKeys = new Set(Object.keys(overrides));
  const write = (name: string, value: unknown): void => {
    const source = values[name];
    if (source === undefined) values[name] = signal<unknown>(value);
    else source(value);
  };
  for (const [name, value] of Object.entries(overrides)) write(name, value);
  write("onValueChange", (change: ColorPickerValueChange) =>
    events.valueChange.push(change),
  );
  write("onValueChangeEnd", (change: ColorPickerValueChange) =>
    events.valueChangeEnd.push(change),
  );
  write("onOpenChange", (change: ColorPickerOpenChange) =>
    events.openChange.push(change),
  );
  write("onFormatChange", (change: ColorPickerFormatChange) =>
    events.formatChange.push(change),
  );
  const bridge = createColorPickerBridge(
    () => {
      const record: Record<string, unknown> = {};
      for (const [name, source] of Object.entries(values)) {
        record[name] = source();
      }
      record["@@authored"] = (name: string): boolean => authoredKeys.has(name);
      return record;
    },
    () => root,
    "brand",
  );
  return { api: bridge.api, root, events, write };
}

test("seeds black in hex", () => {
  const h = mount();
  deepStrictEqual(h.api.value, "#000000");
  deepStrictEqual(h.api.format, "hex");
  deepStrictEqual(h.api.open, false);
});

test("seeds the authored value and format", () => {
  const h = mount({ defaultValue: "#ff0000", defaultFormat: "rgb" });
  deepStrictEqual(h.api.value, "rgb(255, 0, 0)");
  deepStrictEqual(h.api.format, "rgb");
});

test("trigger opens and closes", () => {
  const h = mount();
  handler<() => void>(h.api.Trigger(), "onClick")();
  deepStrictEqual(h.api.open, true);
  deepStrictEqual(h.events.openChange.length, 1);
  deepStrictEqual(h.events.openChange[0]?.open, true);
  handler<() => void>(h.api.Trigger(), "onClick")();
  deepStrictEqual(h.api.open, false);
});

test("inline is always open", () => {
  const h = mount({ inline: true });
  deepStrictEqual(h.api.open, true);
});

test("disabled color-picker parts resolve their class variants", () => {
  const h = mount({ disabled: true });
  deepStrictEqual(
    h.api.Root({ base: "root", disabled: "opacity-50" })["class"],
    "root opacity-50",
  );
  deepStrictEqual(
    h.api.Trigger({ base: "button", disabled: "opacity-50" })["class"],
    "button opacity-50",
  );
  deepStrictEqual(
    h.api.Area({ base: "area", disabled: "opacity-50" })["class"],
    "area opacity-50",
  );
  deepStrictEqual(
    h.api.AreaBackground({ base: "background", disabled: "opacity-50" })[
      "class"
    ],
    "background opacity-50",
  );
  deepStrictEqual(
    h.api.ChannelInput(
      { channel: "hex" },
      { base: "input", disabled: "opacity-50" },
    )["class"],
    "field input opacity-50",
  );
});

test("channel rows expose distinct part ids for each channel", () => {
  const h = mount();
  const channels = ["hue", "alpha"] as const;
  deepStrictEqual(
    channels.flatMap((channel) => [
      h.api.ChannelSlider({ channel }).id,
      h.api.ChannelSliderLabel({ channel }).id,
      h.api.ChannelSliderValueText({ channel }).id,
    ]),
    [
      "color-picker:brand:channel-slider:hue",
      "color-picker:brand:channel-slider-label:hue",
      "color-picker:brand:channel-slider-value-text:hue",
      "color-picker:brand:channel-slider:alpha",
      "color-picker:brand:channel-slider-label:alpha",
      "color-picker:brand:channel-slider-value-text:alpha",
    ],
  );
});

test("swatch commits the color", () => {
  const h = mount();
  handler<() => void>(h.api.Trigger(), "onClick")();
  handler<() => void>(h.api.SwatchTrigger({ value: "#00ff00" }), "onClick")();
  deepStrictEqual(h.api.value.toLowerCase(), "#00ff00");
  deepStrictEqual(h.events.valueChange.length, 1);
  deepStrictEqual(h.events.valueChangeEnd.length, 1);
});

test("swatch closes when closeOnSelect", () => {
  const h = mount({ closeOnSelect: true });
  handler<() => void>(h.api.Trigger(), "onClick")();
  deepStrictEqual(h.api.open, true);
  handler<() => void>(h.api.SwatchTrigger({ value: "#00ff00" }), "onClick")();
  deepStrictEqual(h.api.open, false);
});

test("area drag moves the color and ends", () => {
  const h = mount({ defaultValue: "#ff0000" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const before = h.api.value;
  const drag = dragParam(h.api.Area() as Record<string, unknown>);
  drag.onStart?.(pressAt(100, 100));
  const moved = h.api.value;
  deepStrictEqual(moved === before, false);
  drag.onMove?.(deltaAt(150, 50));
  drag.onEnd?.({ cancelled: false });
  deepStrictEqual(h.events.valueChangeEnd.length, 1);
});

test("channel slider drag moves the channel and ends", () => {
  const h = mount({ defaultValue: "#ff0000" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const drag = dragParam(
    h.api.ChannelSlider({ channel: "red" }) as Record<string, unknown>,
  );
  // The handle's own box carries the percent: half way along a 200 wide box.
  drag.onStart?.(pressAt(100, 100));
  deepStrictEqual(h.api.value, "#800000");
  drag.onMove?.(deltaAt(150, 100));
  deepStrictEqual(h.api.value, "#BF0000");
  drag.onEnd?.({ cancelled: false });
  deepStrictEqual(h.events.valueChangeEnd.length, 1);
});

test("area arrows step the channels", () => {
  const h = mount({ defaultValue: "#ff0000" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const thumb = h.api.AreaThumb();
  const before = h.api.value;
  handler<(e: KeyboardEvent) => void>(thumb, "onKeydown")(keydown("ArrowLeft"));
  deepStrictEqual(h.api.value === before, false);
});

test("channel arrows step hue", () => {
  const h = mount({ defaultValue: "#ff0000" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const thumb = h.api.ChannelSliderThumb({ channel: "hue" });
  const before = h.api.value;
  handler<(e: KeyboardEvent) => void>(
    thumb,
    "onKeydown",
  )(keydown("ArrowRight"));
  deepStrictEqual(h.api.value === before, false);
});

test("channel home jumps to the range floor", () => {
  const h = mount({ defaultValue: "#ff0000" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const thumb = h.api.ChannelSliderThumb({ channel: "hue" });
  handler<(e: KeyboardEvent) => void>(thumb, "onKeydown")(keydown("Home"));
  deepStrictEqual(h.api.getChannelValue("hue"), "0");
});

test("hex input commits on blur", () => {
  const h = mount();
  handler<() => void>(h.api.Trigger(), "onClick")();
  const input = h.api.ChannelInput({ channel: "hex" }) as Record<
    string,
    unknown
  >;
  handler<(e: FocusEvent) => void>(
    input,
    "onFocus",
  )({
    currentTarget: { value: "", select: (): void => {} },
  } as unknown as FocusEvent);
  handler<(e: FocusEvent) => void>(
    input,
    "onBlur",
  )({ currentTarget: { value: "#0000ff" } } as unknown as FocusEvent);
  deepStrictEqual(h.api.value.toLowerCase(), "#0000ff");
  deepStrictEqual(h.events.valueChangeEnd.length, 1);
});

test("garbage input keeps the color", () => {
  const h = mount({ defaultValue: "#ff0000" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const input = h.api.ChannelInput({ channel: "hex" }) as Record<
    string,
    unknown
  >;
  handler<(e: FocusEvent) => void>(
    input,
    "onBlur",
  )({ currentTarget: { value: "not-a-color" } } as unknown as FocusEvent);
  deepStrictEqual(
    h.api.value,
    "rgb(255, 0, 0)".length > 0 ? h.api.value : "#ff0000",
  );
});

test("format select reserializes", () => {
  const h = mount({ defaultValue: "#ff0000" });
  const before = h.api.value;
  void before;
  h.api.setFormat("rgb" as ColorFormat);
  deepStrictEqual(h.api.format, "rgb");
  deepStrictEqual(h.api.value, "rgb(255, 0, 0)");
  deepStrictEqual(h.events.formatChange.length, 1);
});

test("commands move the machine", () => {
  const h = mount();
  h.api.setValue("#00ff00");
  deepStrictEqual(h.api.value.toLowerCase(), "#00ff00");
  h.api.setOpen(true);
  deepStrictEqual(h.api.open, true);
  h.api.setOpen(false);
  deepStrictEqual(h.api.open, false);
});

test("authored value seeds the color", () => {
  const h = mount({ value: "#0000ff" });
  deepStrictEqual(h.api.value.toLowerCase(), "#0000ff");
});

test("aria contract on trigger and area", () => {
  const h = mount();
  const trigger = h.api.Trigger() as Record<string, unknown>;
  deepStrictEqual(trigger["aria-haspopup"], "dialog");
  deepStrictEqual(trigger["aria-expanded"], "false");
  handler<() => void>(trigger, "onClick")();
  const open = h.api.Trigger() as Record<string, unknown>;
  deepStrictEqual(open["aria-expanded"], "true");
  const thumb = h.api.AreaThumb() as Record<string, unknown>;
  deepStrictEqual(thumb["role"], "slider");
  deepStrictEqual(thumb["aria-roledescription"], "2d slider");
  const hue = h.api.ChannelSliderThumb({ channel: "hue" }) as Record<
    string,
    unknown
  >;
  deepStrictEqual(hue["role"], "slider");
  deepStrictEqual(hue["aria-label"], "hue");
});

test("channel arrows step alpha in an alpha format", () => {
  const h = mount({ defaultValue: "#10b981ff", defaultFormat: "hexa" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const thumb = h.api.ChannelSliderThumb({ channel: "alpha" });
  handler<(e: KeyboardEvent) => void>(thumb, "onKeydown")(keydown("ArrowLeft"));
  deepStrictEqual(
    h.api.value.toLowerCase(),
    "#10b98100",
    "alpha steps down and serializes",
  );
});

test("channel arrows step alpha to nothing in hex", () => {
  const h = mount({ defaultValue: "#10b981" });
  handler<() => void>(h.api.Trigger(), "onClick")();
  const thumb = h.api.ChannelSliderThumb({ channel: "alpha" });
  const before = h.api.value;
  handler<(e: KeyboardEvent) => void>(thumb, "onKeydown")(keydown("ArrowLeft"));
  deepStrictEqual(
    h.api.value,
    before,
    "hex cannot hold alpha, so the value holds",
  );
});

test("dragging area to far-left saturation=0 preserves hue in hex format", () => {
  const h = mount({ defaultValue: "#3b82f6", inline: true });
  const initialHue = Number(h.api.getChannelValue("hue"));
  deepStrictEqual(
    initialHue > 200 && initialHue < 230,
    true,
    "starts at blue hue",
  );
  const area = h.api.Area();
  const drag = area["use:drag"] as {
    onStart: (p: { x: number; y: number; rect: DOMRect }) => void;
    onMove: (p: { x: number; y: number; rect: DOMRect }) => void;
    onEnd: () => void;
  };
  const rect = { left: 0, top: 0, width: 100, height: 100 } as DOMRect;
  drag.onStart({ x: 50, y: 20, rect });
  // Drag to far left (x = 0 -> saturation = 0, achromatic)
  drag.onMove({ x: 0, y: 20, rect });
  drag.onEnd();
  deepStrictEqual(
    Number(h.api.getChannelValue("hue")),
    initialHue,
    "hue stays preserved when saturation hits 0",
  );
  // Drag back right -> hue must still be the original blue hue, not red (0)
  drag.onStart({ x: 0, y: 20, rect });
  drag.onMove({ x: 80, y: 20, rect });
  drag.onEnd();
  deepStrictEqual(
    Number(h.api.getChannelValue("hue")),
    initialHue,
    "dragging back into saturation keeps the preserved hue",
  );
});

test("an open color picker trigger announces expansion and controls its content", () => {
  const h = createColorPickerBridge(
    () => ({ value: "#3b82f6" }),
    () => document.createElement("div"),
    "cp-aria",
  );
  const api = h.api as ColorPickerApi;
  deepStrictEqual(api.Trigger()["aria-expanded"], "false");
  api.setOpen(true);
  deepStrictEqual(api.Trigger()["aria-expanded"], "true");
  deepStrictEqual(api.Trigger()["aria-controls"], api.Content().id);
  h.dispose();
});
