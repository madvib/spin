import { createAction } from "./action.ts";
import type { ElementAction } from "./action.ts";

/**
 * Position a floating node against an anchor, reporting the geometry the
 * bag carries as custom properties.
 *
 * The platform owns the measurement: the anchor's rect against the
 * positioner's offset parent, re-read on resize, scroll, and param change.
 * The measurement reports through `onGeometry`, and the bag turns it into
 * the style object the geometry channel owns (`--anchor-x/y/w`) — the
 * action writes no styles itself, the same split the menu's anchor vars
 * keep. The recipe's bracketed utilities decide what each var feeds, so
 * the theme still owns appearance and the vars are data, not styles.
 *
 * Placement is a suggestion the viewport can veto: a panel below the
 * anchor with no room below flips above, and the flip reports alongside
 * the geometry so the origin utility can follow. Anything fancier
 * (collision middleware, arrow centering) is a consumer decision, not
 * this action's.
 */

export type AnchorPlacement = "top" | "bottom" | "left" | "right";

export interface AnchorGeometry {
  /** Anchor's left edge relative to the positioner's offset parent. */
  readonly x: number;
  /** Panel's top edge relative to the positioner's offset parent. */
  readonly y: number;
  /** Anchor width, for min-width matching. */
  readonly w: number;
  /** Anchor height, for a mask that frames it. */
  readonly h: number;
  /** The side the panel actually sits on, after the viewport's veto. */
  readonly placement: AnchorPlacement;
}

export interface AnchorParam {
  /**
   * Element the panel positions against; the node's previous sibling when
   * absent. A resolver is called on every measure, so a bag created before
   * the trigger mounts still binds the actual trigger element.
   */
  readonly anchor?: Element | null | (() => Element | null);
  /** Preferred side; flips when the preferred side has no room. */
  readonly placement?: AnchorPlacement;
  /** Gap between anchor and panel, in pixels. */
  readonly offset?: number;
  /**
   * Stretch the panel to the anchor's width (`min-width`). Defaults to
   * `true` for the menu-class callers that match their trigger; panels
   * with intrinsic content width (tooltips, popovers) pass `false` and
   * keep their own width, capped by their recipe's `max-width`.
   */
  readonly matchWidth?: boolean;
  /** Fresh geometry; the bag turns this into custom properties. */
  readonly onGeometry?: (geometry: AnchorGeometry) => void;
}

export const anchor: ElementAction<AnchorParam | undefined> = createAction((node, param) => {
  let current: AnchorParam | undefined = param;
  let last: string | undefined;

  const resolveAnchor = (): Element | null => {
    const bound = typeof current?.anchor === "function" ? current.anchor() : current?.anchor;
    return bound instanceof Element ? bound : node.previousElementSibling;
  };

  // offsetParent is null for a hidden node and in layout-less DOMs; the
  // parent element is the honest fallback, not a second code path.
  const resolveHost = (): Element | null =>
    node instanceof HTMLElement ? node.offsetParent ?? node.parentElement : null;

  const measure = (): void => {
    const anchorEl = resolveAnchor();
    if (!(anchorEl instanceof HTMLElement)) return;
    if (!(node instanceof HTMLElement)) return;
    // A top-layer node (an open popover) has no offset parent and positions
    // against the viewport: client rects are already viewport coordinates,
    // so the host origin is zero and the recipe positions `fixed`.
    const topLayer = (() => {
      try {
        return node.matches(":popover-open");
      } catch {
        return false;
      }
    })();
    const host = topLayer ? null : resolveHost();
    if (!topLayer && host === null) return;
    const gap = current?.offset ?? 8;
    const want = current?.placement ?? "bottom";
    const anchorRect = anchorEl.getBoundingClientRect();
    const hostRect = host?.getBoundingClientRect();
    const hostLeft = hostRect?.left ?? 0;
    const hostTop = hostRect?.top ?? 0;
    const hostBottom = hostRect?.bottom ?? globalThis.innerHeight ?? 0;
    const panelHeight = node.offsetHeight;
    const panelWidth = node.offsetWidth;
    const viewportBottom = Number.isFinite(globalThis.innerHeight) ? (globalThis.innerHeight as number) : hostBottom;
    const roomBelow = Math.max(hostBottom - anchorRect.bottom - gap, viewportBottom - anchorRect.bottom - gap);
    const roomAbove = Math.max(anchorRect.top - hostTop - gap, anchorRect.top - gap);
    const hostRight = hostRect?.right ?? globalThis.innerWidth ?? 0;
    const viewportRight = Number.isFinite(globalThis.innerWidth) ? (globalThis.innerWidth as number) : hostRight;
    const roomRight = Math.max(hostRight, viewportRight) - anchorRect.right - gap;
    const hostLeftEdge = hostRect?.left ?? 0;
    const viewportLeftRoom = Number.isFinite(globalThis.innerWidth) ? anchorRect.left : 0;
    const roomLeft = Math.max(anchorRect.left - hostLeftEdge, viewportLeftRoom) - gap;
    const horizontal = want === "left" || want === "right";
    // The flip is sticky-free: each measurement answers from current room,
    // so a resize that restores room flips back without stored state.
    const placement: AnchorPlacement = horizontal
      ? (want === "right"
        ? (roomRight < panelWidth && roomLeft > roomRight ? "left" : "right")
        : (roomLeft < panelWidth && roomRight > roomLeft ? "right" : "left"))
      : (want === "bottom"
        ? (roomBelow < panelHeight && roomAbove > roomBelow ? "top" : "bottom")
        : (roomAbove < panelHeight && roomBelow > roomAbove ? "bottom" : "top"));
    const viewportWidth = globalThis.innerWidth;
    const shiftX = (x: number): number => {
      if (!Number.isFinite(viewportWidth) || !Number.isFinite(panelWidth)) return x;
      const viewX = hostLeft + x;
      const overflowRight = viewX + panelWidth + gap - (viewportWidth as number);
      if (overflowRight > 0) return Math.max(-hostLeft + gap, x - overflowRight);
      const overflowLeft = gap - viewX;
      if (overflowLeft > 0) return x + overflowLeft;
      return x;
    };
    // Side placements centre on the anchor; a panel taller than the room
    // the anchor sits in shifts back inside the viewport instead of
    // spilling past its edge.
    const shiftY = (y: number): number => {
      if (!Number.isFinite(viewportBottom) || !Number.isFinite(panelHeight)) return y;
      const viewY = hostTop + y;
      const overflowBottom = viewY + panelHeight + gap - (viewportBottom as number);
      if (overflowBottom > 0) y -= overflowBottom;
      const overflowTop = gap - (hostTop + y);
      if (overflowTop > 0) y += overflowTop;
      return y;
    };
    const geometry: AnchorGeometry = horizontal
      ? {
        x: placement === "right"
          ? anchorRect.right - hostLeft + gap
          : anchorRect.left - hostLeft - panelWidth - gap,
        y: shiftY(anchorRect.top - hostTop + (anchorRect.height - panelHeight) / 2),
        w: anchorRect.width,
        h: anchorRect.height,
        placement,
      }
      : {
        x: shiftX(anchorRect.left - hostLeft),
        y: placement === "bottom"
          ? anchorRect.bottom - hostTop + gap
          : anchorRect.top - hostTop - panelHeight - gap,
        w: anchorRect.width,
        h: anchorRect.height,
        placement,
      };
    const key = `${geometry.x},${geometry.y},${geometry.w},${geometry.h},${panelWidth},${panelHeight},${geometry.placement}`;
    if (key === last) return;
    last = key;
    // Action owns positioning end-to-end: write literals directly, no
    // render cycle, no vars. The literals only land on a positioned node,
    // so an unpositioned one takes its positioning from the layer it is
    // measured against — absolute in an offset parent, fixed on the top
    // layer — while a recipe that placed itself keeps its own.
    if (node instanceof HTMLElement) {
      if (node.style.position === "") {
        node.style.position = topLayer ? "fixed" : "absolute";
      }
      node.style.left = `${geometry.x}px`;
      node.style.top = `${geometry.y}px`;
      // Width matching is the default for menu-class panels; an intrinsic
      // panel clears any inline min-width a width-matching measure set.
      node.style.minWidth = (current?.matchWidth ?? true) ? `${geometry.w}px` : "";
    }
    current?.onGeometry?.(geometry);
  };
  // The observer is a re-measure trigger, not the measure itself: without
  // one (a layout-less DOM) scroll, resize, and param changes still report.
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => measure()) : undefined;
  ro?.observe(node);
  const scrollRoot = node.ownerDocument;
  const onScroll = (): void => measure();
  const onResize = (): void => measure();
  const view = scrollRoot.defaultView;
  scrollRoot.addEventListener("scroll", onScroll, { capture: true, passive: true });
  view?.addEventListener("resize", onResize);
  measure();
  // A panel that starts hidden measures nothing: `offsetWidth` is 0 behind
  // `hidden`, so the shift that would hold it in the viewport computes
  // against no width and the open lands where the closed measure put it.
  // The resize observer fires when the open changes the node's own box,
  // but a show that also moves an ancestor (or a DOM without an observer)
  // needs a second trigger: watch the hidden state itself and re-measure
  // the frame the panel paints.
  const visibly = (): boolean => {
    if (!(node instanceof HTMLElement)) return false;
    if (node.hasAttribute("hidden")) return false;
    try {
      if (node.closest("[hidden]") !== null) return false;
    } catch {
      return false;
    }
    return true;
  };
  let shown = visibly();
  // The constructor lives on the node's own view: the bare global is
  // absent in layout-less DOMs (and in the test harness), while the
  // document's view carries it.
  const viewOf = (node.ownerDocument as Document | undefined)?.defaultView;
  const Mutation = viewOf?.MutationObserver ??
    (typeof MutationObserver === "function" ? MutationObserver : undefined);
  const watcher = Mutation !== undefined
    ? new Mutation(() => {
      const now = visibly();
      if (now && !shown) measure();
      shown = now;
    })
    : undefined;
  if (watcher !== undefined && node instanceof HTMLElement) {
    watcher.observe(node, { attributes: true, attributeFilter: ["hidden"] });
    watcher.observe(node.parentElement ?? node.ownerDocument.documentElement, {
      attributes: true,
      attributeFilter: ["hidden"],
      subtree: true,
    });
  }

  return {
    update: (next) => {
      current = next;
      measure();
    },
    destroy: () => {
      ro?.disconnect();
      watcher?.disconnect();
      scrollRoot.removeEventListener("scroll", onScroll, true);
      view?.removeEventListener("resize", onResize);
    },
  };
});
