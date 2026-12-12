import type { AssignFor, GuardFor } from "@spinjs/components/fsm";
import type { FloatingPanelEvents } from "./floating-panel.events.ts";
import type {
  FloatingPanelContext,
  FloatingPanelSize,
} from "./floating-panel.state.ts";
import {
  clampPosition,
  clampSize,
  effectiveBounds,
  sizeOf,
} from "./floating-panel.state.ts";

type FPAssign<K extends keyof FloatingPanelEvents = keyof FloatingPanelEvents> =
  AssignFor<
    FloatingPanelContext,
    FloatingPanelEvents,
    K
  >;

export const clearDragFrom: FPAssign = () => ({ dragFrom: null });

export const clearResizeFrom: FPAssign = () => ({
  resizeFrom: null,
  axis: null,
});

export const setSize: FPAssign<"SIZE.SET"> = (ctx, event) => {
  const size = sizeOf(event.size);
  if (size === null) return {};
  return { size: clampSize(ctx, size) };
};

/** A newly measured containing rect (mount, gesture start, container or
 * viewport resize): re-fit size and position inside it. At the maximized
 * stage the panel is the rect; at the minimized stage only the width is
 * the machine's, the height stays the header's. */
export const setBoundary: FPAssign<"BOUNDARY.SET"> = (ctx, event) => {
  const w = Math.round(event.w);
  const h = Math.round(event.h);
  if (!(w > 0) || !(h > 0)) return {};
  const next = { ...ctx, boundary: { w, h } };
  const size = ctx.stage === "maximized"
    ? { w, h }
    : ctx.stage === "minimized"
    ? { w: clampSize(next, ctx.size).w, h: ctx.size.h }
    : clampSize(next, ctx.size);
  const position = ctx.stage === "maximized"
    ? { x: 0, y: 0 }
    : clampPosition(next, ctx.position.x, ctx.position.y, size);
  const sameBoundary = ctx.boundary.w === w && ctx.boundary.h === h;
  const sameSize = size.w === ctx.size.w && size.h === ctx.size.h;
  const samePosition = position.x === ctx.position.x &&
    position.y === ctx.position.y;
  if (sameBoundary && sameSize && samePosition) return {};
  return { boundary: { w, h }, size, position };
};

export const minimize: FPAssign<"MINIMIZE"> = (ctx) => {
  if (ctx.stage === "minimized") return {};
  return ctx.stage === "restored"
    ? {
      stage: "minimized",
      restoreSize: { ...ctx.size },
      restorePosition: { ...ctx.position },
    }
    : { stage: "minimized" };
};

export const maximize: FPAssign<"MAXIMIZE"> = (ctx) => {
  if (ctx.stage === "maximized") return {};
  const measured = ctx.boundary.w > 0 && ctx.boundary.h > 0;
  return {
    restoreSize: ctx.stage === "restored" ? { ...ctx.size } : ctx.restoreSize,
    restorePosition: ctx.stage === "restored"
      ? { ...ctx.position }
      : ctx.restorePosition,
    stage: "maximized",
    // The measured containing rect is the maximized size. Unmeasured,
    // the restored size stands — the presentation fills the stage and
    // reports the boundary, which re-fits the size then.
    size: measured ? { ...ctx.boundary } : { ...ctx.size },
    position: { x: 0, y: 0 },
  };
};

export const restore: FPAssign<"RESTORE"> = (ctx) => {
  if (ctx.stage === "restored") return {};
  const size = clampSize(ctx, ctx.restoreSize ?? ctx.size);
  return {
    stage: "restored",
    size,
    position: clampPosition(
      ctx,
      (ctx.restorePosition ?? ctx.position).x,
      (ctx.restorePosition ?? ctx.position).y,
      size,
    ),
    restoreSize: null,
    restorePosition: null,
  };
};

export const escapeCancel: FPAssign<"ESCAPE"> = (ctx) => {
  const back: {
    position?: { readonly x: number; readonly y: number };
    size?: FloatingPanelSize;
  } = {};
  if (ctx.dragFrom !== null) back.position = { ...ctx.dragFrom };
  if (ctx.resizeFrom !== null) back.size = { ...ctx.resizeFrom.size };
  return { ...back, dragFrom: null, resizeFrom: null, axis: null };
};

export const dragStart: FPAssign<"DRAG.START"> = (ctx) => ({
  dragFrom: { ...ctx.position },
});

export const resizeStart: FPAssign<"RESIZE.START"> = (ctx, event) => ({
  resizeFrom: { size: { ...ctx.size }, position: { ...ctx.position } },
  axis: { x: event.x, y: event.y },
});

export const dragMove: FPAssign<"DRAG.MOVE"> = (ctx, event) => {
  const from = ctx.dragFrom ?? ctx.position;
  return { position: clampPosition(ctx, from.x + event.dx, from.y + event.dy) };
};

export const resizeMove: FPAssign<"RESIZE.MOVE"> = (ctx, event) => {
  const origin = ctx.resizeFrom;
  if (origin === null) return {};
  const axis = ctx.axis ?? { x: 0, y: 0 };
  const { min: lo, max: hi } = effectiveBounds(ctx);
  const w = Math.min(
    hi.w,
    Math.max(
      lo.w,
      origin.size.w + (axis.x === 1 ? event.dx : axis.x === -1 ? -event.dx : 0),
    ),
  );
  const h = Math.min(
    hi.h,
    Math.max(
      lo.h,
      origin.size.h + (axis.y === 1 ? event.dy : axis.y === -1 ? -event.dy : 0),
    ),
  );
  const size = { w, h };
  // West/north edges carry the position with the size delta; every edge
  // then clamps the whole box inside the measured boundary, so a corner
  // gesture grows both axes without ever leaving the stage.
  const x = axis.x === -1
    ? origin.position.x - (w - origin.size.w)
    : origin.position.x;
  const y = axis.y === -1
    ? origin.position.y - (h - origin.size.h)
    : origin.position.y;
  return { size, position: clampPosition(ctx, x, y, size) };
};

export const cancelDragToOpen: FPAssign = (ctx) => ({
  position: ctx.dragFrom ?? ctx.position,
});

export const restoreResizeGeometry: FPAssign = (ctx) => {
  if (ctx.resizeFrom === null) return {};
  return {
    size: { ...ctx.resizeFrom.size },
    position: { ...ctx.resizeFrom.position },
  };
};

// guards
export const closeOnEscape: GuardFor<
  FloatingPanelContext,
  FloatingPanelEvents
> = (ctx) => ctx.closeOnEscape;

export const canDrag: GuardFor<FloatingPanelContext, FloatingPanelEvents> = (
  ctx,
) => ctx.draggable && ctx.stage !== "maximized" && ctx.stage !== "minimized";

export const canResize: GuardFor<FloatingPanelContext, FloatingPanelEvents> = (
  ctx,
) => ctx.resizable && ctx.stage !== "maximized" && ctx.stage !== "minimized";
