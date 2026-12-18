import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaControls,
  ariaCurrent,
  ariaHidden,
  ariaPressed,
  ariaRoleDescription,
  authoredProps,
  type ComponentDef,
  defineComponent,
  isComposing,
  isRecord,
  liveRegion,
  resolveTwins,
  type SlotViewFor,
  type ViewFor,
} from "../runtime/index.ts";
import { carouselMachine } from "./carousel.fsm.ts";

export { carouselMachine } from "./carousel.fsm.ts";
import {
  type CarouselArgs,
  type CarouselContext,
  type CarouselDragStatus,
  type CarouselSlide,
  type CarouselState,
  initial,
  lastPageOf,
  pageCountFor,
  pageOf,
  slidesOf,
  slidesPerMoveOf,
  slidesPerPageOf,
} from "./carousel.state.ts";
import type { CarouselEvents } from "./carousel.events.ts";

export type { CarouselDragStatus, CarouselSlide };

/** Native scroll-snap owns motion; no transform is written. */

export interface CarouselItemProps {
  readonly index: number;
  readonly snapAlign?: "start" | "end" | "center";
}

export interface CarouselIndicatorProps {
  readonly index: number;
  readonly readOnly?: boolean;
}

export interface CarouselReadout {
  value: string;
}

export interface CarouselIndexChange {
  readonly index: number;
  readonly pageCount: number;
}

export interface CarouselDragStatusChange {
  readonly status: CarouselDragStatus;
  readonly index: number;
}

export interface CarouselAutoplayStatusChange {
  readonly status: "playing" | "stopped";
  readonly index: number;
}

const DEFAULT_IN_VIEW_THRESHOLD_PERCENT = 60;

/** The authored threshold is a percentage; the observer wants a 0..1 fraction. */
const intersectThreshold = (raw: unknown): number => {
  const percent = typeof raw === "number" && Number.isFinite(raw)
    ? raw
    : DEFAULT_IN_VIEW_THRESHOLD_PERCENT;
  return Math.min(1, Math.max(0, percent / 100));
};

const derive = (parsed: Record<string, unknown>): {
  readonly slidesPerPage: number;
  readonly perMove: number;
  readonly autoSize: boolean;
  readonly slideCount: number;
  readonly pageCount: number;
} => {
  const slidesPerPage = slidesPerPageOf(parsed["slidesPerPage"]);
  const perMove = slidesPerMoveOf(parsed["slidesPerMove"], slidesPerPage);
  const autoSize = parsed["autoSize"] === true;
  const slideCount = slidesOf(parsed["items"]).length;
  return {
    slidesPerPage,
    perMove,
    autoSize,
    slideCount,
    pageCount: pageCountFor(slideCount, perMove, slidesPerPage, autoSize),
  };
};

type Ctx = CarouselContext;

type ScopeLike = ViewFor<CarouselContext, CarouselEvents, CarouselState>;
type SlotLike<R> = SlotViewFor<
  R,
  CarouselContext,
  CarouselEvents,
  CarouselState
>;

const movesOf = (ctx: Ctx): number => Math.max(1, Math.trunc(ctx.perMove));
const canPrev = (ctx: Ctx): boolean => ctx.loop || ctx.index > 0;
const canNext = (ctx: Ctx): boolean =>
  ctx.loop || ctx.index < lastPageOf(ctx.pageCount);

/** Outlives one api build, keyed by the bridge's stable id function. */
interface CarouselView {
  appliedKey: string;
  readonly readout: CarouselReadout;
}
type IdFn = (part: string, slot?: number) => string;

const viewByBridge = new WeakMap<IdFn, CarouselView>();
const viewOf = (id: (part: string, slot?: number) => string): CarouselView => {
  let view = viewByBridge.get(id);
  if (view === undefined) {
    view = { appliedKey: "", readout: { value: "" } };
    viewByBridge.set(id, view);
  }
  return view;
};

/** Whether the track holds a tabbable descendant: the track itself
 * leaves the tab order then. */
const hasTabbable = (scope: ScopeLike): boolean => {
  const group = queryChild(scope.root(), `[id="${scope.id("itemGroup")}"]`);
  if (group === null || typeof group.querySelector !== "function") return false;
  return group.querySelector(TABBABLE) !== null;
};

const TABBABLE =
  "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])";

const isIdFn = (id: unknown): id is (part: string, slot?: number) => string =>
  typeof id === "function";

const fallbackId: (part: string, slot?: number) => string = () => "";

/** Current page first (in view the moment the index moves); the observer adds slides a drag passes through. */
const onCurrentPage = (ctx: Ctx, index: number): boolean => {
  if (ctx.slidesInView.includes(index)) return true;
  const start = ctx.index * movesOf(ctx);
  const perMove = Math.max(
    1,
    Math.min(
      ctx.slidesPerPage > 0 ? ctx.slidesPerPage : 1,
      ctx.slides.length - start || 1,
    ),
  );
  return index >= start && index < start + perMove;
};

const slideInView = (scope: ScopeLike, index: number): boolean =>
  onCurrentPage(scope.context, index);

/** Root-scoped lookup only; a malformed selector reports null, never a throw. */
const queryChild = (root: Element | null, selector: string): Element | null => {
  if (root === null || typeof root.querySelector !== "function") return null;
  try {
    return root.querySelector(selector);
  } catch {
    return null;
  }
};

/** Capability check, not `instanceof`: the node may come from another realm. */
const isScrollable = (node: Element | null): node is HTMLElement =>
  node !== null &&
  typeof (node as HTMLElement).scrollTo === "function" &&
  typeof node.getBoundingClientRect === "function";

const applyScroll = (
  id: (part: string, slot?: number) => string,
  root: () => Element,
  horizontal: boolean,
  page: number,
  perMove: number,
  behavior: ScrollBehavior,
): void => {
  const group = queryChild(root(), `[id="${id("itemGroup")}"]`);
  if (!isScrollable(group)) return;
  const target = queryChild(group, `[data-index="${page * perMove}"]`);
  if (target === null || typeof target.getBoundingClientRect !== "function") return;
  const axis: "left" | "top" = horizontal ? "left" : "top";
  const from = group.getBoundingClientRect()[axis];
  const to = target.getBoundingClientRect()[axis];
  const at = axis === "left" ? group.scrollLeft : group.scrollTop;
  group.scrollTo({ [axis]: to - from + at, behavior });
};

const syncView = (
  id: (part: string, slot?: number) => string,
  root: () => Element,
  horizontal: boolean,
  index: number,
  pageCount: number,
  perMove: number,
): void => {
  const view = viewOf(id);
  const key = `${index}:${pageCount}`;
  if (key === view.appliedKey) return;
  const first = view.appliedKey === "";
  view.appliedKey = key;
  const request = typeof requestAnimationFrame === "function"
    ? requestAnimationFrame
    : (fn: () => void): number => {
      fn();
      return 0;
    };
  request(() =>
    applyScroll(id, root, horizontal, index, perMove, first ? "auto" : "smooth")
  );
};

/** The slide whose start edge sits closest to the container's start edge. */
const settlePage = (scope: ScopeLike): number => {
  const ctx = scope.context;
  const horizontal = scope.context.orientation !== "vertical";
  const group = queryChild(scope.root(), `[id="${scope.id("itemGroup")}"]`);
  if (
    group === null || typeof group.querySelectorAll !== "function" ||
    typeof group.getBoundingClientRect !== "function"
  ) return ctx.index;
  const axis: "left" | "top" = horizontal ? "left" : "top";
  const start = group.getBoundingClientRect()[axis];
  let best = ctx.index;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const slide of group.querySelectorAll("[data-index]")) {
    if (
      typeof slide.getBoundingClientRect !== "function" ||
      typeof slide.getAttribute !== "function"
    ) continue;
    const at = Number.parseInt(slide.getAttribute("data-index") ?? "", 10);
    if (!Number.isFinite(at)) continue;
    const distance = Math.abs(slide.getBoundingClientRect()[axis] - start);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = Math.min(
        Math.max(0, Math.floor(at / movesOf(ctx))),
        lastPageOf(ctx.pageCount),
      );
    }
  }
  return best;
};

const onTrackKeydown = (scope: ScopeLike, event: KeyboardEvent): void => {
  if (
    event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
    isComposing(event)
  ) return;
  const horizontal = scope.context.orientation !== "vertical";
  const rtl = scope.context.dir === "rtl";
  const forward = horizontal
    ? event.key === (rtl ? "ArrowLeft" : "ArrowRight")
    : event.key === "ArrowDown";
  const back = horizontal
    ? event.key === (rtl ? "ArrowRight" : "ArrowLeft")
    : event.key === "ArrowUp";
  if (forward) scope.send({ type: "NEXT" });
  else if (back) scope.send({ type: "PREV" });
  else if (event.key === "Home") scope.send({ type: "GO_TO", index: 0 });
  else if (event.key === "End") {
    scope.send({
      type: "GO_TO",
      index: lastPageOf(scope.context.pageCount),
    });
  } else return;
  event.preventDefault();
};

/** Memoized on the slides' identity: the slot bag memo keys on the row object. */
const indexedRowsBySlides = new WeakMap<
  readonly CarouselSlide[],
  readonly (CarouselSlide & { readonly index: number })[]
>();

const indexedRows = (
  slides: readonly CarouselSlide[],
): readonly (CarouselSlide & { readonly index: number })[] => {
  const hit = indexedRowsBySlides.get(slides);
  if (hit !== undefined) return hit;
  const built = slides.map((slide, index) => ({ ...slide, index }));
  indexedRowsBySlides.set(slides, built);
  return built;
};

export const def = {
  name: "carousel",
  elementProps: {
    allowMouseDrag: attrParsers.bool,
    autoSize: attrParsers.bool,
    autoplay: attrParsers.bool,
    autoplayDelay: attrParsers.int,
    defaultLoop: attrParsers.bool,
    dir: coerceAttrValue,
    inViewThreshold: attrParsers.int,
    index: attrParsers.int,
    items: attrParsers["object[]"],
    loop: attrParsers.bool,
    orientation: coerceAttrValue,
    slidesPerMove: coerceAttrValue,
    slidesPerPage: attrParsers.int,
  },
  machine: (args: CarouselArgs, authored: (name: string) => boolean) =>
    carouselMachine(args, authored),
  start: (
    raw: Record<string, unknown>,
  ) => (raw["autoplay"] === true ? "autoplay" : "idle"),
  // The first positioning must not glide; later moves glide.
  mounted: ({ props, id, root }) => {
    const shaped = initial(
      resolveTwins(props, authoredProps(() => props)) as CarouselArgs,
      authoredProps(() => props),
    );
    syncView(
      id,
      root,
      shaped.orientation !== "vertical",
      shaped.index,
      shaped.pageCount,
      shaped.perMove,
    );
  },
  settled: ({ after, id, root }: {
    readonly after: {
      readonly context: CarouselContext;
      readonly state: CarouselState;
    };
    readonly id: (part: string, slot?: unknown) => string;
    readonly root: () => Element;
  }) => {
    const ctx = after.context;
    syncView(
      id,
      root,
      ctx.orientation !== "vertical",
      ctx.index,
      ctx.pageCount,
      ctx.perMove,
    );
  },
  reconcile: ({ context, parsed, send }) => {
    const ctx = context;
    const d = derive(parsed);
    ctx.slideParams = {
      perMove: d.perMove,
      slidesPerPage: d.slidesPerPage,
      autoSize: d.autoSize,
      slideCount: d.slideCount,
    };
    ctx.slides = slidesOf(parsed["items"]);
    ctx.orientation = parsed["orientation"] === "vertical"
      ? "vertical"
      : "horizontal";
    ctx.allowMouseDrag = parsed["allowMouseDrag"] === true;
    const delay = parsed["autoplayDelay"];
    if (typeof delay === "number" && Number.isFinite(delay)) {
      ctx.autoplayDelay = delay;
    }
    ctx.dir = typeof parsed["dir"] === "string" ? parsed["dir"] : ctx.dir;
    const threshold = parsed["inViewThreshold"];
    if (typeof threshold === "number" && Number.isFinite(threshold)) {
      ctx.inViewThreshold = threshold;
    }
    ctx.autoSize = d.autoSize;
    ctx.slidesPerPage = d.slidesPerPage;
    let moved = false;
    if (ctx.perMove !== d.perMove) {
      ctx.perMove = d.perMove;
      moved = true;
    }
    if (ctx.pageCount !== d.pageCount) {
      send({ type: "PAGES.SET", count: d.pageCount });
      moved = true;
    }
    return moved;
  },
  parts: {
    root: {
      attrs: (scope) => ({
        id: scope.id(""),
        role: "region",
        ...ariaRoleDescription("carousel"),
        "data-state": scope.state === "autoplay" ? "playing" : "idle",
        onPointerdown: (): void => scope.send({ type: "POINTER.DOWN" }),
        "use:autoplay": {
          interval: scope.context.autoplayDelay,
          enabled: scope.state === "autoplay",
          onTick: (): void => scope.send({ type: "AUTOPLAY.TICK" }),
        },
      }),
    },
    control: {
      attrs: (_scope: ScopeLike) => ({
        role: "group",
        "aria-label": "Carousel controls",
      }),
    },
    itemGroup: {
      id: "item-group",
      variants: (scope) => ({
        horizontal: scope.context.orientation !== "vertical",
        vertical: scope.context.orientation === "vertical",
        dragging: scope.context.dragStatus === "dragging",
      }),
      attrs: (scope) => {
        const ctx = scope.context;
        const horizontal = scope.context.orientation !== "vertical";
        const playing = scope.state === "autoplay";
        return {
          id: scope.id("itemGroup"),
          "data-orientation": scope.context.orientation,
          ...(ctx.dragStatus === "dragging" ? { "data-dragging": "" } : {}),
          ...liveRegion({ live: playing ? "off" : "polite" }),
          tabindex: hasTabbable(scope) ? -1 : 0,
          onFocusin: (): void => scope.send({ type: "VIEWPORT.FOCUS" }),
          onFocusout: (): void => scope.send({ type: "VIEWPORT.BLUR" }),
          onKeydown: (event: KeyboardEvent): void =>
            onTrackKeydown(scope, event),
          onScrollend: (): void =>
            scope.send({ type: "SCROLL.SETTLE", index: settlePage(scope) }),
          ...(scope.context.allowMouseDrag === true && horizontal
            ? {
              "use:drag-scroll": {
                onDragStart: (): void => scope.send({ type: "DRAG.START" }),
                // No movement means no `scrollend` will fire.
                onDragEnd: (velocity: number): void => {
                  scope.send({ type: "DRAG.END" });
                  if (velocity === 0) {
                    scope.send({
                      type: "SCROLL.SETTLE",
                      index: settlePage(scope),
                    });
                  }
                },
              },
            }
            : {}),
          "use:resize-observer": {
            onResize: (): void => {
              const ctx = scope.context;
              if (ctx.dragStatus === "dragging") return;
              viewOf(scope.id).appliedKey = "";
              syncView(
                scope.id,
                scope.root,
                scope.context.orientation !== "vertical",
                ctx.index,
                ctx.pageCount,
                scope.context.perMove,
              );
            },
          },
        };
      },
    },
    prevTrigger: {
      id: "prev-trigger",
      variants: (scope) => ({
        focused: scope.context.focusedId === scope.id("prevTrigger"),
      }),
      attrs: (scope) => {
        const can = canPrev(scope.context);
        return {
          id: scope.id("prevTrigger"),
          type: "button",
          "aria-label": "Previous slide",
          ...ariaControls(scope, { part: "itemGroup" }),
          "data-disabled": can ? undefined : "",
          "data-focus": scope.context.focusedId === scope.id("prevTrigger")
            ? ""
            : undefined,
          disabled: !can,
          onFocus: (): void =>
            scope.send({ type: "PART.FOCUS", id: scope.id("prevTrigger") }),
          onBlur: (): void =>
            scope.send({ type: "PART.BLUR", id: scope.id("prevTrigger") }),
          onClick: (): void => scope.send({ type: "PREV" }),
        };
      },
    },
    nextTrigger: {
      id: "next-trigger",
      variants: (scope) => ({
        focused: scope.context.focusedId === scope.id("nextTrigger"),
      }),
      attrs: (scope) => {
        const can = canNext(scope.context);
        return {
          id: scope.id("nextTrigger"),
          type: "button",
          "aria-label": "Next slide",
          ...ariaControls(scope, { part: "itemGroup" }),
          "data-disabled": can ? undefined : "",
          "data-focus": scope.context.focusedId === scope.id("nextTrigger")
            ? ""
            : undefined,
          disabled: !can,
          onFocus: (): void =>
            scope.send({ type: "PART.FOCUS", id: scope.id("nextTrigger") }),
          onBlur: (): void =>
            scope.send({ type: "PART.BLUR", id: scope.id("nextTrigger") }),
          onClick: (): void => scope.send({ type: "NEXT" }),
        };
      },
    },
    autoplayTrigger: {
      id: "autoplay-trigger",
      variants: (scope) => ({
        playing: scope.state === "autoplay",
        focused: scope.context.focusedId === scope.id("autoplayTrigger"),
      }),
      attrs: (scope) => {
        const playing = scope.state === "autoplay";
        return {
          id: scope.id("autoplayTrigger"),
          type: "button",
          "aria-label": playing
            ? "Stop slide rotation"
            : "Start slide rotation",
          ...ariaPressed(playing),
          "data-focus": scope.context.focusedId === scope.id("autoplayTrigger")
            ? ""
            : undefined,
          onFocus: (): void =>
            scope.send({ type: "PART.FOCUS", id: scope.id("autoplayTrigger") }),
          onBlur: (): void =>
            scope.send({ type: "PART.BLUR", id: scope.id("autoplayTrigger") }),
          onClick: (): void =>
            scope.send({ type: playing ? "AUTOPLAY.STOP" : "AUTOPLAY.START" }),
        };
      },
    },
    indicatorGroup: {
      id: "indicator-group",
      attrs: (scope) => ({
        id: scope.id("indicatorGroup"),
        role: "group",
        "aria-label": "Slides",
        onKeydown: (event: KeyboardEvent): void => onTrackKeydown(scope, event),
      }),
    },
    progressText: {
      id: "progress-text",
      attrs: (scope) => ({
        id: scope.id("progressText"),
        "data-state": scope.state === "autoplay" ? "playing" : "paused",
      }),
    },
    autoplayProgress: {
      id: "autoplay-progress",
      variants: (scope) => ({
        playing: scope.state === "autoplay",
      }),
      attrs: (scope) => ({
        id: scope.id("autoplayProgress"),
        "data-state": scope.state === "autoplay" ? "playing" : "paused",
        ...ariaHidden(true),
      }),
    },
    autoplayProgressFill: {
      id: "autoplay-progress-fill",
      variants: (scope) => ({
        playing: scope.state === "autoplay",
      }),
      attrs: (scope) => ({
        "data-state": scope.state === "autoplay" ? "playing" : "paused",
      }),
    },
  },
  slots: {
    item: {
      indexes: (context) => indexedRows(context.slides),
      variants: (scope: SlotLike<{ readonly index: number }>) => ({
        inView: slideInView(scope, scope.slot.index),
      }),
      attrs: (scope: SlotLike<{ readonly index: number }>) => {
        const item = scope.slot;
        const inView = slideInView(scope, item.index);
        return {
          id: scope.id("item", item.index),
          role: "group",
          "data-index": item.index,
          "data-orientation": scope.context.orientation,
          "data-inview": inView ? "" : undefined,
          ...ariaRoleDescription("slide"),
          "aria-label": `${item.index + 1} of ${scope.context.slides.length}`,
          ...ariaHidden(!inView),
          "use:intersect": {
            threshold: intersectThreshold(scope.context.inViewThreshold),
            onVisibility: (visible: boolean): void => {
              scope.send({
                type: "SLIDE.VIEW",
                index: item.index,
                inView: visible,
              });
            },
          },
        };
      },
    },
    indicator: {
      indexes: (context) => indexedRows(context.slides),
      variants: (
        scope: SlotLike<{ readonly index: number; readonly label: string }>,
      ) => ({
        current: pageOf(scope.context, scope.slot.index) === scope.context.index,
        focused: scope.context.focusedId ===
          scope.id("indicator", scope.slot.index),
      }),
      attrs: (
        scope: SlotLike<{ readonly index: number; readonly label: string }>,
        arg?: unknown,
      ) => {
        const item = scope.slot;
        const readOnly = isRecord(arg) && arg["readOnly"] === true;
        const current = pageOf(scope.context, item.index) === scope.context.index;
        return {
          id: scope.id("indicator", item.index),
          type: "button",
          "data-index": item.index,
          "data-orientation": scope.context.orientation,
          "data-current": current ? "" : undefined,
          ...ariaCurrent(current),
          "aria-label": `${
            item.index + 1
          } of ${scope.context.slides.length} — ${item.label}`,
          "data-readonly": readOnly ? "" : undefined,
          "data-focus":
            scope.context.focusedId === scope.id("indicator", item.index)
              ? ""
              : undefined,
          onFocus: (): void =>
            scope.send({
              type: "PART.FOCUS",
              id: scope.id("indicator", item.index),
            }),
          onBlur: (): void =>
            scope.send({
              type: "PART.BLUR",
              id: scope.id("indicator", item.index),
            }),
          onClick: (): void => {
            if (readOnly) return;
            scope.send({ type: "GO_TO", index: pageOf(scope.context, item.index) });
          },
        };
      },
    },
  },
  commands: {
    next: { event: () => ({ type: "NEXT" }) },
    prev: { event: () => ({ type: "PREV" }) },
    goTo: {
      event: ([index]: [index: number]) => ({
        type: "GO_TO" as const,
        index: Math.trunc(index),
      }),
    },
    setAutoplay: {
      event: ([on]: [on: boolean]) => ({
        type: on ? "AUTOPLAY.START" as const : "AUTOPLAY.STOP" as const,
      }),
    },
    scrollToIndex: {
      event: ([index]: [index: number], context: CarouselContext) => ({
        type: "GO_TO" as const,
        index: Math.floor(Math.trunc(index) / movesOf(context)),
      }),
    },
    scrollTo: {
      event: ([page]: [page: number]) => ({
        type: "GO_TO" as const,
        index: Math.trunc(page),
      }),
    },
    scrollNext: { event: () => ({ type: "NEXT" }) },
    scrollPrev: { event: () => ({ type: "PREV" }) },
    play: { event: () => ({ type: "AUTOPLAY.START" }) },
    pause: { event: () => ({ type: "AUTOPLAY.STOP" }) },
    refresh: {
      event: (_args, context: CarouselContext) => {
        const params = context.slideParams;
        return {
          type: "PAGES.SET",
          count: pageCountFor(
            params.slideCount,
            params.perMove,
            params.slidesPerPage,
            params.autoSize,
          ),
        };
      },
    },
  },
  readers: {
    slides: { read: (context) => [...context.slides] },
    focused: { read: (context) => context.focused },
    index: { read: (context) => context.index },
    pageCount: { read: (context) => context.pageCount },
    slidesInView: { read: (context) => [...context.slidesInView] },
    isPlaying: { read: (_context, state) => state === "autoplay" },
    isDragging: { read: (context) => context.dragStatus === "dragging" },
    isSettling: { read: (context) => context.dragStatus === "settling" },
    dragStatus: { read: (context) => context.dragStatus },
    canScrollNext: { read: (context) => canNext(context) },
    canScrollPrev: { read: (context) => canPrev(context) },
  },
  methods: {
    getProgress: {
      call: (
        context: CarouselContext,
      ) => (context.pageCount > 0 ? context.index / context.pageCount : 0),
    },
    getProgressText: {
      call: (context: CarouselContext) =>
        `${context.index + 1} / ${context.pageCount}`,
    },
    getProgressRows: {
      call: (context: CarouselContext, _state, _args, _props, id) => {
        const ctx = context;
        const view = viewOf(isIdFn(id) ? id : fallbackId);
        view.readout.value = `${ctx.index + 1} / ${ctx.pageCount}`;
        return [view.readout];
      },
    },
    isInView: {
      call: (
        context: CarouselContext,
        _state,
        [index]: [index: number],
      ): boolean =>
        Number.isFinite(index) && onCurrentPage(context, index),
    },
  },
  events: {
    "index-change": {
      prop: "onIndexChange",
      watch: (context) => [context.index, context.pageCount],
      detail: (watched: readonly unknown[]) => ({
        index: typeof watched[0] === "number" ? watched[0] : 0,
        pageCount: typeof watched[1] === "number" ? watched[1] : 0,
      }),
    },
    "drag-status-change": {
      prop: "onDragStatusChange",
      watch: (context) => [context.dragStatus, context.index],
      detail: (watched: readonly unknown[]) => {
        const status = watched[0];
        const index = watched[1];
        const known: CarouselDragStatus =
          status === "focus" || status === "dragging" || status === "settling"
            ? status
            : "idle";
        return { status: known, index: typeof index === "number" ? index : 0 };
      },
    },
    "autoplay-status-change": {
      prop: "onAutoplayStatusChange",
      watch: (_context, state) => [state === "autoplay"],
      detail: (watched, _event, _props, context: CarouselContext) => ({
        status: watched[0] === true ? "playing" : "stopped",
        index: context.index,
      }),
    },
  },
} satisfies ComponentDef<
  CarouselContext,
  CarouselEvents,
  Record<string, unknown>,
  CarouselArgs,
  CarouselState
>;

export type CarouselApi = ApiOf<typeof def>;
/** Carousel for paging through slides with drag, autoplay and indicators. Includes control, item group, prev/next triggers, indicator group and progress parts. */
export const carousel = defineComponent(def);
