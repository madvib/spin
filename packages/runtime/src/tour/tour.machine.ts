import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaHidden,
  type ComponentDef,
  defineComponent,
  type ViewFor,
} from "../runtime/index.ts";
import { tourMachine } from "./tour.fsm.ts";

export { tourMachine } from "./tour.fsm.ts";
import type { TourArgs, TourContext, TourState } from "./tour.state.ts";
import type { TourEvents } from "./tour.events.ts";
import type { TourDismissChange, TourStepChange } from "./tour.events.ts";
import type { TourStepRecord } from "./tour.state.ts";

export type {
  TourArgs,
  TourDismissChange,
  TourState,
  TourStepChange,
  TourStepRecord,
};

type ScopeLike = ViewFor<TourContext, TourEvents, TourState>;
type Send = (
  event: { readonly type: string } & Record<string, unknown>
) => void;

const runningState = (state: string): boolean =>
  state === "resolving" || state === "scrolling" || state === "active";

const progressOf = (ctx: TourContext): string =>
  `${ctx.step + 1} of ${ctx.steps.length}`;

const RESOLVE_BUDGET_MS = 2000;
const RESOLVE_POLL_MS = 50;
const SCROLL_SETTLE_MS = 150;
const CARD_WIDTH_PX = 320;
const CARD_WIDTH_FRACTION = 0.9;
const CARD_HEIGHT_PX = 160;
const POPUP_GAP = "0.5rem";
const MASK_LAYERS = "linear-gradient(#000, #000), linear-gradient(#000, #000)";
const measure = (
  el: HTMLElement,
  padding: number,
): TourContext["spotlight"] => {
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left - padding,
    y: rect.top - padding,
    w: rect.width + padding * 2,
    h: rect.height + padding * 2,
  };
};

// Keyed by bridge send: the def-built api may rebuild, tracker memory must not.
const trackers = new WeakMap<Send, () => void>();
const timers = new WeakMap<Send, ReturnType<typeof setTimeout>>();

const clearTimer = (send: Send): void => {
  const timer = timers.get(send);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(send);
};

const later = (send: Send, fn: () => void, ms: number): void => {
  clearTimer(send);
  timers.set(
    send,
    setTimeout(() => {
      timers.delete(send);
      fn();
    }, ms),
  );
};

const stopTracking = (send: Send): void => {
  clearTimer(send);
  trackers.get(send)?.();
  trackers.delete(send);
};

const trackTarget = (
  send: Send,
  el: HTMLElement,
  spotlightPadding: number,
  initialGeo: TourContext["spotlight"],
): void => {
  stopTracking(send);
  if (typeof document === "undefined") return;
  const keyOf = (geo: TourContext["spotlight"]): string =>
    `${geo.x}|${geo.y}|${geo.w}|${geo.h}`;
  let last = keyOf(initialGeo);
  const report = (): void => {
    if (el.isConnected === false) {
      stopTracking(send);
      return;
    }
    const geo = measure(el, spotlightPadding);
    const key = keyOf(geo);
    if (key === last) return;
    last = key;
    send({ type: "SPOTLIGHT.SET", x: geo.x, y: geo.y, w: geo.w, h: geo.h });
  };
  const view = document.defaultView;
  document.addEventListener("scroll", report, { capture: true, passive: true });
  view?.addEventListener("resize", report);
  const observer = typeof ResizeObserver === "function"
    ? new ResizeObserver(report)
    : undefined;
  observer?.observe(el);
  // Parent resize covers reflow pushing the target.
  if (el.parentElement !== null) observer?.observe(el.parentElement);
  trackers.set(send, () => {
    document.removeEventListener("scroll", report, true);
    view?.removeEventListener("resize", report);
    observer?.disconnect();
  });
};

/** A malformed target selector counts as missing, never a throw. */
const queryTarget = (target: string): HTMLElement | null => {
  if (typeof document === "undefined") return null;
  try {
    const el = document.querySelector(target);
    return el instanceof HTMLElement ? el : null;
  } catch {
    return null;
  }
};

const resolveAndScroll = (
  send: Send,
  target: string,
  spotlightPadding: number,
): void => {
  const deadline = Date.now() + RESOLVE_BUDGET_MS;
  if (target === "") {
    const w = typeof window === "undefined" ? 0 : window.innerWidth;
    const h = typeof window === "undefined" ? 0 : window.innerHeight;
    const cardW = Math.min(CARD_WIDTH_PX, w * CARD_WIDTH_FRACTION);
    send({
      type: "SPOTLIGHT.SET",
      x: (w - cardW) / 2,
      y: (h - CARD_HEIGHT_PX) / 2,
      w: cardW,
      h: CARD_HEIGHT_PX,
    });
    send({ type: "TARGET.RESOLVED" });
    send({ type: "SCROLL.END" });
    return;
  }
  const attempt = (): void => {
    const el = queryTarget(target);
    if (el !== null) {
      const geo = measure(el, spotlightPadding);
      send({ type: "SPOTLIGHT.SET", x: geo.x, y: geo.y, w: geo.w, h: geo.h });
      send({ type: "TARGET.RESOLVED" });
      trackTarget(send, el, spotlightPadding, geo);
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      later(send, () => {
        if (el.isConnected) {
          const settled = measure(el, spotlightPadding);
          send({
            type: "SPOTLIGHT.SET",
            x: settled.x,
            y: settled.y,
            w: settled.w,
            h: settled.h,
          });
        }
        send({ type: "SCROLL.END" });
      }, SCROLL_SETTLE_MS);
      return;
    }
    if (Date.now() >= deadline) {
      send({ type: "TARGET.NOT_FOUND" });
      return;
    }
    later(send, attempt, RESOLVE_POLL_MS);
  };
  attempt();
};

export const def = {
  name: "tour",
  elementProps: {
    disabled: attrParsers.bool,
    label: coerceAttrValue,
    spotlightPadding: attrParsers.int,
    step: attrParsers.int,
    steps: coerceAttrValue,
  },
  machine: (args: TourArgs, authored) => tourMachine(args, authored),
  start: "inactive",
  settled: ({ event, after, send }) => {
    if (after.state === "inactive") stopTracking(send);
    if (
      event.type !== "START" &&
      event.type !== "STEP.NEXT" &&
      event.type !== "STEP.PREV" &&
      event.type !== "STEP.SET"
    ) {
      return;
    }
    if (after.state !== "resolving") return;
    stopTracking(send);
    const context = after.context;
    const step = context.steps[context.step] ?? null;
    if (step === null) return;
    const padding = context.spotlightPadding;
    resolveAndScroll(send, step.target, padding);
  },
  parts: {
    root: {
      attrs: (scope: ScopeLike) => ({
        "data-state": runningState(scope.state) ? "running" : "closed",
      }),
    },
    backdrop: {
      attrs: (scope: ScopeLike) => {
        const geo = scope.context.spotlight;
        const step = scope.context.steps[scope.context.step] ?? null;
        // The mask cuts the spotlight box out of the scrim; targetless
        // steps keep the scrim whole. The target is never lifted above it.
        const cutout = runningState(scope.state) && step !== null &&
          step.target !== "" && geo.w > 0 && geo.h > 0;
        const layers = MASK_LAYERS;
        return {
          ...ariaHidden(true),
          "data-state": runningState(scope.state) ? "open" : "closed",
          style: cutout
            ? {
              WebkitMaskImage: layers,
              WebkitMaskSize: `100% 100%, ${geo.w}px ${geo.h}px`,
              WebkitMaskPosition: `0px 0px, ${geo.x}px ${geo.y}px`,
              WebkitMaskRepeat: "no-repeat",
              WebkitMaskComposite: "xor",
              maskImage: layers,
              maskSize: `100% 100%, ${geo.w}px ${geo.h}px`,
              maskPosition: `0px 0px, ${geo.x}px ${geo.y}px`,
              maskRepeat: "no-repeat",
              maskComposite: "exclude",
            }
            : {},
        };
      },
    },
    spotlight: {
      attrs: (scope: ScopeLike) => {
        const geo = scope.context.spotlight;
        const ctx = scope.context;
        const step = ctx.steps[ctx.step] ?? null;
        const dialog = step !== null && step.target === "";
        const open = runningState(scope.state) && !dialog;
        return {
          ...ariaHidden(true),
          "data-state": open ? "open" : "closed",
          hidden: !open,
          style: {
            left: `${geo.x}px`,
            top: `${geo.y}px`,
            width: `${geo.w}px`,
            height: `${geo.h}px`,
          },
        };
      },
    },
    positioner: {
      variants: (scope: ScopeLike) => ({
        active: scope.state === "active",
        inactive: scope.state !== "active",
      }),
      attrs: (scope: ScopeLike) => {
        const geo = scope.context.spotlight;
        return {
          "data-state": scope.state === "active"
            ? "active"
            : runningState(scope.state)
            ? "running"
            : "closed",
          style: {
            left: `${geo.x}px`,
            top: `calc(${geo.y}px + ${geo.h}px + ${POPUP_GAP})`,
          },
          "use:dismissable": {
            onOutside: (): void => scope.send({ type: "DISMISS" }),
            onEscape: (): void => scope.send({ type: "DISMISS" }),
          },
        };
      },
    },
    content: {
      attrs: (scope: ScopeLike) => {
        const ctx = scope.context;
        const step = ctx.steps[ctx.step] ?? null;
        return {
          role: "dialog",
          "aria-label": step === null ? ctx.label : step.title,
          "data-state": scope.state === "active" ? "open" : "closed",
          hidden: !runningState(scope.state),
        };
      },
    },
    title: {
      attrs: (_scope: ScopeLike) => ({}),
    },
    description: {
      attrs: (_scope: ScopeLike) => ({}),
    },
    progressText: {
      id: "progress",
      attrs: (scope: ScopeLike) => ({
        text: progressOf(scope.context),
      }),
    },
    startTrigger: {
      id: "start",
      attrs: (scope: ScopeLike) => ({
        "aria-label": "Start tour",
        onClick: (): void => scope.send({ type: "START" }),
      }),
    },
    prevTrigger: {
      id: "prev",
      attrs: (scope: ScopeLike) => ({
        "aria-label": "Previous step",
        hidden: scope.context.step <= 0,
        onClick: (): void => scope.send({ type: "STEP.PREV" }),
      }),
    },
    nextTrigger: {
      id: "next",
      attrs: (scope: ScopeLike) => ({
        "aria-label": "Next step",
        onClick: (): void => scope.send({ type: "STEP.NEXT" }),
      }),
    },
    dismissTrigger: {
      id: "dismiss",
      attrs: (scope: ScopeLike) => ({
        "aria-label": "End tour",
        onClick: (): void => scope.send({ type: "DISMISS" }),
      }),
    },
    skipTrigger: {
      id: "skip",
      attrs: (scope: ScopeLike) => ({
        "aria-label": "Skip tour",
        onClick: (): void => scope.send({ type: "SKIP" }),
      }),
    },
  },
  commands: {
    start: { event: () => ({ type: "START" }) },
    next: { event: () => ({ type: "STEP.NEXT" }) },
    prev: { event: () => ({ type: "STEP.PREV" }) },
    dismiss: { event: () => ({ type: "DISMISS" }) },
    skip: { event: () => ({ type: "SKIP" }) },
    setStep: {
      event: ([step]: [step: number]) => ({ type: "STEP.SET", step }),
    },
    notifyTargetResolved: { event: () => ({ type: "TARGET.RESOLVED" }) },
    notifyTargetNotFound: { event: () => ({ type: "TARGET.NOT_FOUND" }) },
    notifyScrollEnd: { event: () => ({ type: "SCROLL.END" }) },
  },
  readers: {
    step: { read: (context) => context.step },
    steps: { read: (context) => context.steps },
    running: { read: (_context, state) => runningState(state) },
    active: { read: (_context, state) => state === "active" },
    state: { read: (_context, state) => state },
  },
  methods: {
    getTextRows: {
      call: (context: TourContext) => {
        const ctx = context;
        const step = ctx.steps[ctx.step] ?? null;
        const holders = {
          title: step === null ? ctx.label : step.title,
          description: step === null ? "" : step.description,
          progress: progressOf(ctx),
        };
        return [{
          key: "step",
          get title(): string {
            return holders.title;
          },
          get description(): string {
            return holders.description;
          },
          get progress(): string {
            return holders.progress;
          },
        }];
      },
    },
  },
  events: {
    start: {
      prop: "onStart",
      watch: () => [],
      detail: () => ({ step: -1 }),
      select: (event, _before, after: TourContext, states) => {
        if (
          states === undefined || runningState(states.was) ||
          !runningState(states.is)
        ) return null;
        void event;
        return { step: after.step };
      },
    },
    "step-change": {
      prop: "onStepChange",
      watch: () => [],
      detail: () => ({ step: -1 }),
      select: (event, before: TourContext, after: TourContext) => {
        void event;
        if (after.step === before.step || after.step < 0) return null;
        return {
          step: after.step,
          stepId: after.steps[after.step]?.id ?? "",
        };
      },
    },
    dismiss: {
      prop: "onDismiss",
      watch: () => [],
      detail: () => ({ reason: "dismiss" }),
      select: (event, before: TourContext, after: TourContext, states) => {
        if (
          states === undefined || !runningState(states.was) ||
          runningState(states.is)
        ) return null;
        const reason = event.type === "SKIP"
          ? "skip"
          : event.type === "TARGET.NOT_FOUND"
          ? "not-found"
          : states.was === "active" &&
              before.step === after.steps.length - 1 &&
              event.type === "DISMISS"
          ? "complete"
          : "dismiss";
        return { reason, step: before.step };
      },
    },
    complete: {
      prop: "onComplete",
      watch: () => [],
      detail: () => ({}),
      select: (event, before: TourContext, after: TourContext, states) => {
        if (event.type !== "DISMISS" || states?.was !== "active") return null;
        if (before.step !== after.steps.length - 1) return null;
        return {};
      },
    },
  },
} satisfies ComponentDef<
  TourContext,
  TourEvents,
  Record<string, unknown>,
  TourArgs,
  TourState
>;

export type TourApi = ApiOf<typeof def>;
/** Tour for guiding users through steps with spotlighted targets. Includes root, backdrop, spotlight, positioner, content and navigation triggers. */
export const tour = defineComponent(def);
