import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  type ComponentDef,
  dataAttr,
  defineComponent,
  disclosureTrigger,
  isRecord,
  type ViewFor,
} from "@spinjs/runtime/runtime";
import type { DragDelta } from "@spinjs/runtime";
import { floatingPanelMachine } from "./floating-panel.fsm.ts";

export { floatingPanelMachine } from "./floating-panel.fsm.ts";
import {
  type FloatingPanelArgs,
  type FloatingPanelContext,
  type FloatingPanelSize,
  type FloatingPanelStage,
  type FloatingPanelState,
  startOpen,
} from "./floating-panel.state.ts";
import type { FloatingPanelEvents } from "./floating-panel.events.ts";

/**
 * Floating-panel definition: the DOM contract as data. This file maps props
 * to channels, parts to attribute bags, and commands to sends.
 *
 * The boundary is the positioner's measured rect, capped to the part of
 * it inside the viewport, reported to the machine at mount (the
 * resize-observer), at every gesture start, and before a maximize — so
 * the machine always clamps against the stage the panel is actually in,
 * at whatever scroll or viewport size it starts from, never a size
 * measured once at open.
 */

export type { FloatingPanelSize, FloatingPanelStage };

/** The stage a stage-trigger addresses: ark's vocabulary. "default"
 * is the panel's restored geometry. */
export interface FloatingPanelStageTrigger {
  readonly stage: "minimized" | "maximized" | "default";
}

export type ResizeEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const EDGES: Readonly<
  Record<ResizeEdge, { readonly x: -1 | 0 | 1; readonly y: -1 | 0 | 1 }>
> = {
  n: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  e: { x: 1, y: 0 },
  w: { x: -1, y: 0 },
  ne: { x: 1, y: -1 },
  nw: { x: -1, y: -1 },
  se: { x: 1, y: 1 },
  sw: { x: -1, y: 1 },
};

const stageOf = (arg: unknown): FloatingPanelStageTrigger["stage"] => {
  if (!isRecord(arg)) return "default";
  const stage: unknown = arg["stage"];
  return stage === "minimized" || stage === "maximized" ? stage : "default";
};

const isEdge = (arg: unknown): arg is ResizeEdge =>
  typeof arg === "string" &&
  (Object.keys(EDGES) as readonly string[]).includes(arg);

const edgeOf = (arg: unknown): ResizeEdge => (isEdge(arg) ? arg : "se");

type ScopeLike = ViewFor<
  FloatingPanelContext,
  FloatingPanelEvents,
  FloatingPanelState
>;

type IdFn = (part: string, slot?: unknown) => string;

/** The positioner's rect capped to its on-screen part: the largest box
 * the panel may fill without leaving the viewport. Null before the
 * positioner exists or measures empty. */
const boundaryOf = (
  scope: ScopeLike,
): { readonly w: number; readonly h: number } | null => {
  const rect = scope.measure("positioner");
  if (rect === null || !(rect.width > 0) || !(rect.height > 0)) return null;
  const view = scope.root().ownerDocument?.defaultView;
  const availW = view !== undefined && view !== null
    ? view.innerWidth - Math.max(rect.left, 0)
    : rect.width;
  const availH = view !== undefined && view !== null
    ? view.innerHeight - Math.max(rect.top, 0)
    : rect.height;
  return {
    w: availW > 0 ? Math.min(rect.width, availW) : rect.width,
    h: availH > 0 ? Math.min(rect.height, availH) : rect.height,
  };
};

const sendBoundary = (scope: ScopeLike): void => {
  const boundary = boundaryOf(scope);
  if (boundary !== null) {
    scope.send({ type: "BOUNDARY.SET", w: boundary.w, h: boundary.h });
  }
};

/** One drag handler set per edge per bridge; the scope reads live through
 * proxies, so a cached closure never goes stale. */
interface DragHandlers {
  readonly onStart: (
    press: {
      readonly altKey: boolean;
      readonly shiftKey: boolean;
      readonly target?: EventTarget | null;
    },
  ) => void;
  readonly onMove: (delta: DragDelta) => void;
  readonly onEnd: (end: { readonly cancelled: boolean }) => void;
}
const dragHandlersByBridge = new WeakMap<IdFn, Map<string, DragHandlers>>();
const dragFor = (scope: ScopeLike, mode: "move" | ResizeEdge): DragHandlers => {
  let byEdge = dragHandlersByBridge.get(scope.id);
  if (byEdge === undefined) {
    byEdge = new Map();
    dragHandlersByBridge.set(scope.id, byEdge);
  }
  const hit = byEdge.get(mode);
  if (hit !== undefined) return hit;
  const made: DragHandlers = {
    onStart: (press) => {
      // Header actions are never drag initiators: a press that lands on
      // a button or control inside the drag handle belongs to it.
      if (mode === "move") {
        const target = press.target;
        if (
          target instanceof Element &&
          target.closest("button, a, input, select, textarea") !== null
        ) return;
      }
      sendBoundary(scope);
      if (mode === "move") scope.send({ type: "DRAG.START" });
      else scope.send({ type: "RESIZE.START", ...EDGES[mode] });
    },
    onMove: (delta: DragDelta) => {
      if (mode === "move") {
        scope.send({ type: "DRAG.MOVE", dx: delta.dx, dy: delta.dy });
      } else scope.send({ type: "RESIZE.MOVE", dx: delta.dx, dy: delta.dy });
    },
    onEnd: () => {
      if (mode === "move") scope.send({ type: "DRAG.END" });
      else scope.send({ type: "RESIZE.END" });
    },
  };
  byEdge.set(mode, made);
  return made;
};

export const def = {
  name: "floating-panel",
  elementProps: {
    closeOnEscape: attrParsers.bool,
    defaultCloseOnEscape: attrParsers.bool,
    defaultDisabled: attrParsers.bool,
    defaultLabel: coerceAttrValue,
    defaultOpen: attrParsers.bool,
    disabled: attrParsers.bool,
    draggable: attrParsers.bool,
    label: coerceAttrValue,
    maxSize: coerceAttrValue,
    minSize: coerceAttrValue,
    open: attrParsers.bool,
    resizable: attrParsers.bool,
    size: coerceAttrValue,
    stage: coerceAttrValue,
  },
  machine: (props, authored) =>
    floatingPanelMachine(props as FloatingPanelArgs, authored),
  start: (raw, authored) => (startOpen(raw, authored) ? "open" : "closed"),
  reconcile: ({ context, state, parsed, authored, send }) => {
    // The stage and the open fact are STATE channels: their moves are
    // separate events and the contract carries one event per field, so
    // they are reconciled here; the size, which is one event, is the
    // machine's contract.
    if (authored("stage")) {
      const stage: unknown = parsed["stage"];
      const outer =
        stage === "minimized" || stage === "maximized" || stage === "restored"
          ? stage
          : null;
      if (outer !== null && context.stage !== outer) {
        send(
          outer === "minimized"
            ? { type: "MINIMIZE" }
            : outer === "maximized"
            ? { type: "MAXIMIZE" }
            : { type: "RESTORE" },
        );
        return true;
      }
    }
    if (authored("open")) {
      const outer = parsed["open"] === true;
      const open = state !== "closed";
      if (open !== outer) {
        send(outer ? { type: "OPEN" } : { type: "CLOSE" });
        return true;
      }
    }
    return false;
  },
  parts: {
    trigger: {
      variants: (scope) => ({
        closed: scope.state === "closed",
        open: scope.state !== "closed",
      }),
      attrs: (scope) => {
        const open = scope.state !== "closed";
        return {
          id: scope.id("trigger"),
          "aria-label": scope.context.label,
          ...disclosureTrigger(scope, {
            expanded: open,
            hasPopup: "dialog",
            controls: { part: "positioner" },
          }),
          "data-state": open ? "open" : "closed",
          hidden: open,
          onClick: (): void => scope.send({ type: open ? "CLOSE" : "OPEN" }),
        };
      },
    },
    positioner: {
      variants: (scope) => ({
        open: scope.state !== "closed",
        closed: scope.state === "closed",
        dragging: scope.state === "dragging",
        resizing: scope.state === "resizing",
        disabled: scope.context.disabled === true,
      }),
      attrs: (scope: ScopeLike) => {
        const ctx = scope.context;
        const open = scope.state !== "closed";
        return {
          id: scope.id("positioner"),
          role: "dialog",
          "aria-label": scope.context.label,
          "data-state": open ? "open" : "closed",
          "data-stage": ctx.stage,
          "data-dragging": scope.attr(scope.state === "dragging"),
          "data-disabled": dataAttr(scope.context.disabled),
          "use:dismissable": {
            onEscape: (): void => scope.send({ type: "ESCAPE" }),
          },
          // The stage box is the boundary: container and viewport
          // resizes re-report it, and the machine re-fits size and
          // position (a maximized panel re-fills) instead of keeping
          // the size it happened to have.
          "use:resize-observer": {
            onResize: (): void => sendBoundary(scope),
          },
        };
      },
    },
    content: {
      variants: (scope) => ({
        open: scope.state !== "closed",
        closed: scope.state === "closed",
        default: scope.context.stage === "restored",
        minimized: scope.context.stage === "minimized",
        maximized: scope.context.stage === "maximized",
      }),
      attrs: (scope) => {
        const ctx = scope.context;
        return {
          id: scope.id("content"),
          // The closed-state utilities (invisible, scale, opacity) live on
          // this element's class list, so the state they key on must live
          // here too — the positioner carries its own copy for its own list.
          "data-state": scope.state === "closed" ? "closed" : "open",
          "data-stage": ctx.stage,
          // The panel's own box: where it sits in the stage and how big
          // it is. The recipe names no var — the bag carries the geometry.
          //
          // The size is the RESTORED size: a stage that draws its own
          // box (the minimized header, the maximized fill) is the
          // recipe's, and the machine's restored size must not fight it
          // with an inline height. So the geometry is the position
          // always, and the size only where the machine owns the box.
          // Geometry by stage: restored is the machine's box at the
          // machine's position; minimized keeps the machine's width and
          // position (the recipe owns the header height); maximized
          // sets no geometry at all — the recipe's fill (width/height
          // full) sizes it to the containing stage, so it always fits
          // the stage and the viewport instead of an inline pixel size.
          // maxWidth/maxHeight 100% backstop every stage until the
          // first boundary report lands.
          style: {
            ...(ctx.stage === "maximized"
              ? { maxWidth: "100%", maxHeight: "100%" }
              : {
                left: `${ctx.position.x}px`,
                top: `${ctx.position.y}px`,
                width: `${ctx.size.w}px`,
                maxWidth: "100%",
                maxHeight: "100%",
                ...(ctx.stage === "minimized"
                  ? {}
                  : { height: `${ctx.size.h}px` }),
              }),
          },
        };
      },
    },
    dragTrigger: {
      variants: (scope) => ({
        dragging: scope.state === "dragging",
        disabled: scope.context.stage !== "restored" ||
          scope.context.disabled === true,
      }),
      id: "drag",
      attrs: (scope) => {
        const ctx = scope.context;
        const disabled = scope.context.disabled;
        return {
          id: scope.id("dragTrigger"),
          "aria-label": "Move",
          "data-dragging": scope.attr(scope.state === "dragging"),
          "data-disabled": dataAttr(ctx.stage !== "restored" || disabled),
          tabIndex: ctx.stage === "restored" && !disabled ? 0 : undefined,
          "use:drag": {
            enabled: ctx.stage === "restored" && !disabled,
            ...dragFor(scope, "move"),
          },
        };
      },
    },
    stageTrigger: {
      variants: (scope, arg?: unknown) => {
        const want = stageOf(arg);
        const staged = scope.context.stage !== "restored";
        return {
          default: want === "default",
          minimized: want === "minimized",
          maximized: want === "maximized",
          hidden: want === "default" ? staged : !staged,
        };
      },
      id: "stage",
      attrs: (scope: ScopeLike, arg?: unknown) => {
        const want = stageOf(arg);
        const staged = scope.context.stage !== "restored";
        const self = want === "default" ? !staged : staged;
        return {
          id: scope.id("stage", want),
          "data-stage": want,
          "aria-label": want === "minimized"
            ? "Minimize"
            : want === "maximized"
            ? "Maximize"
            : "Restore",
          hidden: self,
          type: "button",
          onClick: (): void => {
            // Maximize against the rect as it is now — after any drag
            // or scroll — not the rect measured at mount.
            if (want === "maximized") sendBoundary(scope);
            scope.send({
              type: want === "minimized"
                ? "MINIMIZE"
                : want === "maximized"
                ? "MAXIMIZE"
                : "RESTORE",
            });
          },
        };
      },
    },
    closeTrigger: {
      id: "close",
      attrs: (scope) => ({
        id: scope.id("closeTrigger"),
        "aria-label": "Close",
        onClick: (): void => scope.send({ type: "CLOSE" }),
      }),
    },
    // A part, not a slot: the recipe hands the edge as a bare string,
    // which a slot memo (keyed by object identity) cannot hold. The
    // handlers stay stable through the per-bridge drag cache.
    resizeTrigger: {
      variants: (scope) => ({
        disabled: scope.context.stage !== "restored" ||
          scope.context.disabled === true,
      }),
      id: "resize",
      attrs: (scope: ScopeLike, arg?: unknown) => {
        const edge = edgeOf(arg);
        const ctx = scope.context;
        const disabled = scope.context.disabled;
        return {
          id: scope.id("resizeTrigger", edge),
          "aria-label": `Resize ${edge}`,
          "data-edge": edge,
          "data-disabled": dataAttr(ctx.stage !== "restored" || disabled),
          "use:drag": {
            enabled: ctx.stage === "restored" && !disabled,
            ...dragFor(scope, edge),
          },
        };
      },
    },
  },
  slots: {},
  settled: ({ before, after, focus, root }) => {
    if (before.state === "closed" || after.state !== "closed") return;
    const active = typeof document === "undefined"
      ? null
      : document.activeElement;
    if (active instanceof Element && root().contains(active)) focus("trigger");
  },
  commands: {
    setOpen: { event: () => ({ type: "OPEN" }) },
    close: { event: () => ({ type: "CLOSE" }) },
    minimize: { event: () => ({ type: "MINIMIZE" }) },
    maximize: { event: () => ({ type: "MAXIMIZE" }) },
    restore: { event: () => ({ type: "RESTORE" }) },
  },
  readers: {
    isOpen: { read: (_context, state) => state !== "closed" },
    dragging: { read: (_context, state) => state === "dragging" },
    stage: { read: (context) => context.stage },
    position: { read: (context) => ({ ...context.position }) },
    size: { read: (context) => ({ ...context.size }) },
    state: { read: (_context, state) => state },
  },
  events: {
    "open-change": {
      prop: "onOpenChange",
      watch: (_context, state) => [state !== "closed"],
      detail: (watched: readonly unknown[]) => {
        const open = watched[0];
        return { open: open === true };
      },
    },
    "size-change": {
      prop: "onSizeChange",
      watch: (context) => {
        const size = context.size;
        return [size.w, size.h];
      },
      detail: (_watched, _event, _props, context: FloatingPanelContext) => ({
        size: { ...context.size },
      }),
    },
    "position-change": {
      prop: "onPositionChange",
      watch: (context) => {
        const position = context.position;
        return [position.x, position.y];
      },
      detail: (_watched, _event, _props, context: FloatingPanelContext) => ({
        position: { ...context.position },
      }),
    },
    "stage-change": {
      prop: "onStageChange",
      watch: (context) => [context.stage],
      detail: (watched: readonly unknown[]) => {
        const stage = watched[0];
        const known: FloatingPanelStage =
          stage === "minimized" || stage === "maximized" ? stage : "restored";
        return { stage: known };
      },
    },
  },
} satisfies ComponentDef<
  FloatingPanelContext,
  FloatingPanelEvents,
  Record<string, unknown>,
  FloatingPanelArgs,
  FloatingPanelState
>;
export type FloatingPanelApi = ApiOf<typeof def>;
export const floatingPanel = defineComponent(def);
