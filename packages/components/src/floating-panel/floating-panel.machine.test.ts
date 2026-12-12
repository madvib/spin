import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { parseHTML } from "@spinjs/components/testing";
import { signal } from "@spinjs/components/runtime";
import { def as floatingPanelDef, floatingPanel } from "./floating-panel.presentation.ts";
import { initial } from "./floating-panel.state.ts";
import {
  dragMove,
  maximize,
  resizeMove,
  restore,
  setBoundary,
} from "./floating-panel.transitions.ts";
const createFloatingPanelBridge = floatingPanel.createBridge;
import type { FloatingPanelApi } from "./floating-panel.presentation.ts";
import type { FloatingPanelSize } from "./floating-panel.machine.ts";

const win = parseHTML(
  "<!doctype html><html><body></body></html>",
) as unknown as Record<string, unknown>;
declare const globalThis: Record<string, unknown>;
globalThis.document = win.document;
globalThis.CustomEvent = win.CustomEvent;
globalThis.HTMLElement = win.HTMLElement;
globalThis.Element = win.Element;

/** A bag read for one handler, checked and typed in one place. */
function handler<H>(bag: Record<string, unknown>, key: string): H {
  const value: unknown = bag[key];
  if (typeof value !== "function") throw new Error(`no handler at ${key}`);
  return value as H;
}

type WriteSignal = { (): unknown; (value: unknown): void };

interface Harness {
  readonly api: FloatingPanelApi;
  readonly opens: boolean[];
  readonly stages: string[];
  readonly props: Record<string, WriteSignal>;
  dispose(): void;
}

function harness(initial: Record<string, unknown> = {}): Harness {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const opens: boolean[] = [];
  const stages: string[] = [];
  const store = new Map<string, WriteSignal>();
  const props = (): Record<string, unknown> => {
    const bag: Record<string, unknown> = {};
    for (const [name, cell] of store) bag[name] = cell();
    bag["@@authored"] = (name: string): boolean => store.has(name);
    bag["onOpenChange"] = (d: { open: boolean }): void => {
      opens.push(d.open);
    };
    bag["onStageChange"] = (d: { stage: string }): void => {
      stages.push(d.stage);
    };
    return bag;
  };
  for (const [name, value] of Object.entries(initial)) {
    store.set(name, signal(value) as unknown as WriteSignal);
  }
  const bridge = createFloatingPanelBridge(props, () => root, "test");
  return {
    api: bridge.api,
    opens,
    stages,
    props: Object.fromEntries(store) as Record<string, WriteSignal>,
    dispose: () => bridge.dispose(),
  };
}

/** The drag param a handle's bag carries, with its three handlers. */
const dragParam = (bag: Record<string, unknown>): Record<string, unknown> => {
  const param: unknown = bag["use:drag"];
  if (typeof param !== "object" || param === null) {
    throw new Error("no drag param");
  }
  return param as Record<string, unknown>;
};

const move = (bag: Record<string, unknown>, dx: number, dy: number): void => {
  handler<(d: { dx: number; dy: number }) => void>(dragParam(bag), "onMove")({
    dx,
    dy,
  });
};

const press = (bag: Record<string, unknown>): void => {
  handler<(p: { altKey: boolean; shiftKey: boolean }) => void>(
    dragParam(bag),
    "onStart",
  )({
    altKey: false,
    shiftKey: false,
  });
};

const release = (bag: Record<string, unknown>): void => {
  handler<(end: { cancelled: boolean }) => void>(dragParam(bag), "onEnd")({
    cancelled: false,
  });
};

/** A dismissable bag's escape hatch, read the same way. */
const escape = (bag: Record<string, unknown>): void => {
  const param: unknown = bag["use:dismissable"];
  if (typeof param !== "object" || param === null) {
    throw new Error("no dismissable param");
  }
  handler<() => void>(param as Record<string, unknown>, "onEscape")();
};

test("Given a closed panel / When the trigger clicks / Then it opens and reports", () => {
  const h = harness();
  deepStrictEqual(h.api.isOpen, false);
  handler<() => void>(h.api.Trigger(), "onClick")();
  deepStrictEqual(h.api.isOpen, true, "the trigger opens the panel");
  deepStrictEqual(h.opens, [true], "one open-change for the move");
  h.dispose();
});

test("Given an open panel / When the header drags / Then position moves and a gesture modes appear", () => {
  const h = harness({ defaultOpen: true });
  deepStrictEqual(h.api.state, "open", "open rests in its own state");
  const drag = h.api.DragTrigger();
  deepStrictEqual(drag["tabIndex"], 0, "the handle is focusable while restored");
  press(drag);
  deepStrictEqual(h.api.state, "dragging", "the press enters the gesture");
  move(drag, 40, 12);
  deepStrictEqual(
    h.api.position,
    { x: 40, y: 12 },
    "the delta moves the position",
  );
  // Cumulative from the press: a smaller second delta is not an increment.
  move(drag, 10, 4);
  deepStrictEqual(
    h.api.position,
    { x: 10, y: 4 },
    "the delta is from the press point, not the last move",
  );
  release(drag);
  deepStrictEqual(h.api.state, "open", "the release returns to open");
  h.dispose();
});

test("Given a drag / When Escape arrives / Then position returns to the press point", () => {
  const h = harness({ defaultOpen: true });
  const drag = h.api.DragTrigger();
  press(drag);
  move(drag, 80, 0);
  deepStrictEqual(h.api.position.x, 80, "the drag moved");
  escape(h.api.Positioner());
  deepStrictEqual(
    h.api.position,
    { x: 0, y: 0 },
    "escape cancels back to the press point",
  );
  deepStrictEqual(h.api.state, "open", "and the panel stays open");
  h.dispose();
});

test("Given an east resize / When the pointer moves / Then width grows by the delta", () => {
  const h = harness({ defaultOpen: true });
  const east = h.api.ResizeTrigger("e");
  press(east);
  deepStrictEqual(h.api.state, "resizing");
  move(east, 60, 0);
  const size: FloatingPanelSize = h.api.size;
  deepStrictEqual(size.w, 420, "the east edge grows the width by the delta");
  deepStrictEqual(size.h, 240, "the height is untouched");
  h.dispose();
});

test("Given a west resize / When the pointer moves / Then width shrinks and the left edge follows", () => {
  const h = harness({ defaultOpen: true });
  const west = h.api.ResizeTrigger("w");
  press(west);
  move(west, 40, 0);
  deepStrictEqual(
    h.api.size.w,
    320,
    "the west edge grows the width the other way",
  );
  deepStrictEqual(h.api.position.x, 40, "the left edge moves with the pointer");
  h.dispose();
});

test("Given a west resize / When the pointer moves twice / Then only the origin delta applies", () => {
  const h = harness({ defaultOpen: true });
  const west = h.api.ResizeTrigger("w");
  press(west);
  move(west, 10, 0);
  move(west, 40, 0);
  deepStrictEqual(
    h.api.size.w,
    320,
    "the width follows the cumulative delta once",
  );
  deepStrictEqual(h.api.position.x, 40, "the left edge moved once");
  h.dispose();
});

test("Given a maximized panel / When a drag starts / Then the gesture is refused", () => {
  const h = harness({ defaultOpen: true });
  h.api.maximize();
  deepStrictEqual(h.api.stage, "maximized");
  const drag = h.api.DragTrigger();
  deepStrictEqual(
    drag["tabIndex"],
    undefined,
    "the handle drops out of the tab order",
  );
  press(drag);
  deepStrictEqual(h.api.state, "open", "a maximized panel never drags");
  h.api.restore();
  deepStrictEqual(h.api.stage, "restored", "restore returns the stage");
  h.dispose();
});

test("Given an open panel / When Escape arrives / Then it closes (closeOnEscape)", () => {
  const h = harness({ defaultOpen: true });
  escape(h.api.Positioner());
  deepStrictEqual(h.api.isOpen, false, "escape closes");
  // The seed is a direct service send (like every bridge's): it
  // never reports, so the escape close is the channel's only entry.
  deepStrictEqual(h.opens, [false], "the escape close reports once");
  h.dispose();
});

test("Given closeOnEscape=false / When Escape arrives / Then the panel stays open", () => {
  const h = harness({ defaultOpen: true, closeOnEscape: false });
  escape(h.api.Positioner());
  deepStrictEqual(h.api.isOpen, true, "the panel does not close");
  h.dispose();
});

test("Given an authored stage / When it changes / Then the machine alternates", () => {
  const h = harness({ stage: "restored" });
  const cell = h.props["stage"];
  if (cell === undefined) throw new Error("no stage cell");
  cell("maximized");
  deepStrictEqual(
    h.api.stage,
    "maximized",
    "the host's write alternates the stage",
  );
  deepStrictEqual(
    h.api.size,
    { w: 360, h: 240 },
    "unmeasured, maximize keeps the restored size: the presentation fills the stage and reports the boundary when it measures",
  );
  h.dispose();
});

test("Given a measured boundary / When maximized / Then the size is the boundary and restore returns the original geometry", () => {
  const ctx = {
    ...initial({}, () => false),
    boundary: { w: 700, h: 300 },
    position: { x: 40, y: 20 },
  };
  const maxed = { ...ctx, ...maximize(ctx, { type: "MAXIMIZE" }) };
  deepStrictEqual(maxed.size, { w: 700, h: 300 }, "maximized fills the measured stage");
  deepStrictEqual(maxed.position, { x: 0, y: 0 }, "at the stage origin");
  const restored = { ...maxed, ...restore(maxed, { type: "RESTORE" }) };
  deepStrictEqual(restored.size, { w: 360, h: 240 }, "restore brings the pre-maximize size back");
  deepStrictEqual(restored.position, { x: 40, y: 20 }, "and its position");
});

test("Given a corner resize / When the pointer passes the measured boundary / Then both axes clamp to the boundary, not the authored max", () => {
  const ctx = {
    ...initial({}, () => false),
    boundary: { w: 700, h: 300 },
    resizeFrom: { size: { w: 360, h: 240 }, position: { x: 0, y: 0 } },
    axis: { x: 1 as const, y: 1 as const },
  };
  const moved = resizeMove(ctx, { type: "RESIZE.MOVE", dx: 1000, dy: 1000 });
  deepStrictEqual(moved.size, { w: 700, h: 300 }, "the se corner stops at the stage edge on both axes");
});

test("Given a narrow boundary smaller than the authored minimum / When resizing / Then the panel fits the boundary instead of spilling", () => {
  const ctx = {
    ...initial({ minSize: { w: 380, h: 240 } }, () => false),
    boundary: { w: 300, h: 200 },
    size: { w: 300, h: 200 },
    resizeFrom: { size: { w: 360, h: 240 }, position: { x: 0, y: 0 } },
    axis: { x: 1 as const, y: 1 as const },
  };
  const moved = resizeMove(ctx, { type: "RESIZE.MOVE", dx: -1000, dy: -1000 });
  deepStrictEqual(moved.size, { w: 300, h: 200 }, "the effective minimum is the boundary itself on a narrow screen");
});

test("Given a boundary that shrinks / When it is reported / Then size and position re-fit inside it", () => {
  const ctx = {
    ...initial({ maxSize: { w: 540, h: 480 } }, () => false),
    boundary: { w: 700, h: 500 },
    size: { w: 540, h: 480 },
    position: { x: 400, y: 300 },
  };
  const refit = setBoundary(ctx, { type: "BOUNDARY.SET", w: 320, h: 240 });
  deepStrictEqual(refit.boundary, { w: 320, h: 240 }, "the new boundary lands");
  deepStrictEqual(refit.size, { w: 320, h: 240 }, "the size re-fits to the smaller stage");
  deepStrictEqual(refit.position, { x: 0, y: 0 }, "the position re-fits to the stage origin");
});

test("Given a drag past the measured boundary / When the pointer moves / Then the position clamps inside it", () => {
  const ctx = {
    ...initial({}, () => false),
    boundary: { w: 700, h: 300 },
    dragFrom: { x: 0, y: 0 },
  };
  const moved = dragMove(ctx, { type: "DRAG.MOVE", dx: 5000, dy: 5000 });
  deepStrictEqual(moved.position, { x: 340, y: 60 }, "the panel stays fully inside the stage");
});

test("Given an authored size / When it changes / Then the machine alternates", () => {
  const h = harness({ defaultOpen: true, size: '{"w":400,"h":300}' });
  deepStrictEqual(h.api.size, { w: 400, h: 300 }, "the authored size lands");
  const cell = h.props["size"];
  if (cell === undefined) throw new Error("no size cell");
  cell('{"w":500,"h":200}');
  deepStrictEqual(
    h.api.size,
    { w: 500, h: 200 },
    "the host's write alternates the size",
  );
  h.dispose();
});

test("Given a maximized panel / When the content bag is read / Then no inline geometry fights the stage fill", () => {
  const h = harness({ defaultOpen: true });
  const restored = h.api.Content()["style"] as Record<string, string>;
  deepStrictEqual(restored["width"], "360px", "restored carries the machine width");
  deepStrictEqual(restored["height"], "240px", "restored carries the machine height");
  h.api.maximize();
  const maxed = h.api.Content()["style"] as Record<string, string>;
  deepStrictEqual(maxed["width"], undefined, "maximized sets no inline width: the fill owns it");
  deepStrictEqual(maxed["height"], undefined, "maximized sets no inline height");
  deepStrictEqual(maxed["left"], undefined, "maximized sets no inline left");
  deepStrictEqual(maxed["maxWidth"], "100%", "maximized still caps to the stage");
  h.dispose();
});

test("Given a press on a header action / When the drag handle would start / Then the gesture is refused", () => {
  const h = harness({ defaultOpen: true });
  const drag = h.api.DragTrigger();
  const button = document.createElement("button");
  const header = document.createElement("div");
  const onStart = handler<
    (p: { altKey: boolean; shiftKey: boolean; target?: EventTarget | null }) => void
  >(dragParam(drag), "onStart");
  onStart({ altKey: false, shiftKey: false, target: button });
  deepStrictEqual(h.api.state, "open", "a press on a header button never drags");
  onStart({ altKey: false, shiftKey: false, target: header });
  deepStrictEqual(h.api.state, "dragging", "a press on the bare header still drags");
  h.dispose();
});

test("Given the stage triggers / When called / Then each sends its own event and hides itself", () => {
  const h = harness({ defaultOpen: true });
  const min = h.api.StageTrigger({ stage: "minimized" });
  const max = h.api.StageTrigger({ stage: "maximized" });
  const res = h.api.StageTrigger({ stage: "default" });
  deepStrictEqual(min["aria-label"], "Minimize", "minimize labels");
  deepStrictEqual(max["aria-label"], "Maximize", "maximize labels");
  deepStrictEqual(res["aria-label"], "Restore", "default labels restore");
  deepStrictEqual(res["hidden"], true, "restore hides while restored");
  deepStrictEqual(min["hidden"], false, "minimize shows while restored");
  (min["onClick"] as () => void)();
  deepStrictEqual(h.api.stage, "minimized", "minimize minimizes");
  const min2 = h.api.StageTrigger({ stage: "minimized" });
  deepStrictEqual(min2["hidden"], true, "minimize hides while staged");
  (max["onClick"] as () => void)();
  deepStrictEqual(h.api.stage, "maximized", "maximize maximizes");
  (res["onClick"] as () => void)();
  deepStrictEqual(h.api.stage, "restored", "default restores");
  h.dispose();
});

test("Given staged-to-staged moves / When restoring / Then the original geometry returns", () => {
  const h = harness({ defaultOpen: true });
  (h.api.StageTrigger({ stage: "minimized" })["onClick"] as () =>
    void)();
  (h.api.StageTrigger({ stage: "maximized" })["onClick"] as () =>
    void)();
  (h.api.StageTrigger({ stage: "default" })["onClick"] as () => void)();
  deepStrictEqual(
    h.api.size,
    { w: 360, h: 240 },
    "minimize then maximize then restore keeps 360x240",
  );
  deepStrictEqual(h.api.position, { x: 0, y: 0 }, "and the position");
  h.dispose();
});

test("Given min and max sizes / When resizing past them / Then the size clamps", () => {
  const h = harness({
    defaultOpen: true,
    defaultMinSize: '{"w":280,"h":180}',
    defaultMaxSize: '{"w":500,"h":400}',
  });
  const se = h.api.ResizeTrigger("se");
  press(se);
  move(se, 500, 500);
  release(se);
  deepStrictEqual(h.api.size, { w: 500, h: 400 }, "resize clamps to the max");
  const nw = h.api.ResizeTrigger("nw");
  press(nw);
  move(nw, 500, 500);
  release(nw);
  deepStrictEqual(h.api.size, { w: 280, h: 180 }, "resize clamps to the min");
  h.dispose();
});

test("Given an open panel / When the trigger is read / Then it controls the dialog positioner", () => {
  const h = harness({ defaultOpen: true });
  const trigger = h.api.Trigger();
  const positioner = h.api.Positioner();
  deepStrictEqual(
    trigger["aria-controls"],
    positioner["id"],
    "the trigger names the positioner it opens",
  );
  h.dispose();
});

test("Given a close with focus inside / When it settles / Then focus returns to the trigger", () => {
  const seen: string[] = [];
  const settled = floatingPanelDef.settled;
  if (settled === undefined) throw new Error("the def must settle");
  const root = document.createElement("div");
  const inner = document.createElement("button");
  root.appendChild(inner);
  document.body.appendChild(root);
  Object.defineProperty(document, "activeElement", {
    value: inner,
    configurable: true,
  });
  settled({
    event: { type: "CLOSE" },
    before: { context: {}, state: "open" },
    after: { context: {}, state: "closed" },
    root: () => root,
    focus: (part: string) => seen.push(part),
  } as unknown as Parameters<NonNullable<typeof settled>>[0]);
  deepStrictEqual(seen, ["trigger"], "the trigger retakes focus on close");
  root.remove();
});

test("Given a close with focus outside / When it settles / Then focus stays put", () => {
  const seen: string[] = [];
  const settled = floatingPanelDef.settled;
  if (settled === undefined) throw new Error("the def must settle");
  const root = document.createElement("div");
  const outsider = document.createElement("button");
  document.body.appendChild(root);
  document.body.appendChild(outsider);
  Object.defineProperty(document, "activeElement", {
    value: outsider,
    configurable: true,
  });
  settled({
    event: { type: "CLOSE" },
    before: { context: {}, state: "open" },
    after: { context: {}, state: "closed" },
    root: () => root,
    focus: (part: string) => seen.push(part),
  } as unknown as Parameters<NonNullable<typeof settled>>[0]);
  deepStrictEqual(seen, [], "an outside focus is never yanked");
  root.remove();
  outsider.remove();
});
