import {
  attrParsers,
  coerceAttrValue,
  type ApiOf,
  ariaHidden,
  type ComponentDef,
  defineComponent,
  isRecord,
  liveRegion,
  type SlotViewFor,
  type ViewFor,
} from "../runtime/index.ts";
import {
  formatTime,
  msToTime,
  type Time,
  type TimePart,
  type TimerArgs,
  type TimerContext,
  type TimerState,
} from "./timer.state.ts";
import { timerMachine } from "./timer.fsm.ts";

export { timerMachine } from "./timer.fsm.ts";
import type { TimerEvents } from "./timer.events.ts";

/** The clock is a `use:autoplay` action reporting `onTick`; no interval lives here. */

/** One display row: unit, caption, and whether a separator follows it. */
export interface TimerUnit {
  readonly type: TimePart;
  readonly label: string;
  readonly last: boolean;
}

/** An item part, as Zag types it: the unit the part renders. */
export interface TimerItem {
  readonly type: TimePart;
}

/** A separator part, addressed by the unit it follows; `last` hides the trailing one. */
export interface TimerSeparator {
  readonly after: TimePart;
  readonly last?: boolean | undefined;
}

export type TimerAction = "start" | "pause" | "resume" | "reset" | "restart";

export interface TimerActionTrigger {
  readonly action: TimerAction;
}

export interface TimerTickChange {
  readonly value: number;
  readonly time: Time;
  readonly formattedTime: Time<string>;
}

type ScopeLike = ViewFor<TimerContext, TimerEvents, TimerState>;
type SlotLike<R> = SlotViewFor<R, TimerContext, TimerEvents, TimerState>;

const timeOf = (context: TimerContext): Time => msToTime(context.currentMs);

/** Countdown runs full→empty, stopwatch empty→full; targetless stopwatch is 0. */
const progressOf = (context: TimerContext): number => {
  const { currentMs, startMs, targetMs, countdown } = context;
  const target = targetMs ?? 0;
  const range = target - startMs;
  if (range === 0) return 0;
  const fraction = countdown
    ? (target - currentMs) / range
    : (currentMs - startMs) / range;
  return Math.min(Math.max(fraction, 0), 1);
};

/** Per-bridge clock epoch; each tick's delta is the span since the last send. */
const epochByRoot = new WeakMap<Element, number>();

const separatorAfter = (slot: unknown): TimePart => {
  if (!isRecord(slot)) return "seconds";
  const after: unknown = slot["after"];
  return after === "days" || after === "hours" || after === "minutes" ||
      after === "seconds" || after === "milliseconds"
    ? after
    : "seconds";
};

const isLast = (slot: unknown): boolean =>
  isRecord(slot) && slot["last"] === true;

const isAction = (value: unknown): value is TimerActionTrigger["action"] =>
  typeof value === "string" &&
  (VALID_ACTIONS as Record<string, unknown>)[value] === true;

/** The five valid verbs; anything else is a host bug, refused loudly. */
const actionOf = (slot: unknown): TimerActionTrigger["action"] => {
  const action: unknown = isRecord(slot) ? slot["action"] : undefined;
  if (isAction(action)) return action;
  throw new Error(
    `[timer] Invalid action: ${
      typeof action === "string" ? action : ""
    }. Must be one of: ${Object.keys(VALID_ACTIONS).join(", ")}`,
  );
};

/** Canonical rows. */
const DAY_UNIT: TimerUnit = { type: "days", label: "days", last: false };
const HOUR_UNIT: TimerUnit = { type: "hours", label: "hrs", last: false };
const MINUTE_UNIT: TimerUnit = { type: "minutes", label: "min", last: false };
const SECOND_UNIT: TimerUnit = { type: "seconds", label: "sec", last: true };
const UNITS_WITH_DAYS: readonly TimerUnit[] = [
  DAY_UNIT,
  HOUR_UNIT,
  MINUTE_UNIT,
  SECOND_UNIT,
];
const UNITS_WITHOUT_DAYS: readonly TimerUnit[] = [
  HOUR_UNIT,
  MINUTE_UNIT,
  SECOND_UNIT,
];

/** Days row when now, start, or target reaches a day. */
function showDays(context: TimerContext): boolean {
  return timeOf(context).days > 0 ||
    msToTime(context.startMs).days > 0 ||
    msToTime(context.targetMs ?? 0).days > 0;
}

const ACTIONS: readonly TimerActionTrigger[] = [
  { action: "start" },
  { action: "pause" },
  { action: "resume" },
  { action: "reset" },
  { action: "restart" },
];

const VALID_ACTIONS: Readonly<Record<string, true>> = Object.fromEntries(
  ACTIONS.map((a) => [a.action, true]),
) as Readonly<Record<string, true>>;

export const def = {
  name: "timer",
  elementProps: {
    countdown: attrParsers.bool,
    interval: attrParsers.int,
    startMs: attrParsers.int,
    targetMs: coerceAttrValue,
  },
  machine: (props, authored) => timerMachine(props as TimerArgs, authored),
  start: (raw) => (raw["autoStart"] === true ? "running" : "idle"),

  mounted: ({ root }) => {
    epochByRoot.set(root(), Date.now());
  },
  settled: ({ root }) => {
    epochByRoot.set(root(), Date.now());
  },
  parts: {
    root: {
      attrs: (scope: ScopeLike) => ({
        "data-state": scope.state,
        "use:autoplay": {
          interval: scope.context.interval,
          enabled: scope.state === "running",
          onTick: (): void => {
            const interval = scope.context.interval;
            const epoch = epochByRoot.get(scope.root());
            const elapsed = epoch === undefined ? interval : Date.now() - epoch;
            scope.send({ type: "TICK", deltaMs: Math.max(elapsed, interval) });
          },
        },
      }),
    },
    area: {
      attrs: (scope) => {
        const t = timeOf(scope.context);
        const f = formatTime(t);
        return {
          id: scope.id("area"),
          role: "timer",
          "data-state": scope.state,
          // Zag's translation: the units a screen reader hears.
          "aria-label": `${t.days} days ${f.hours}:${f.minutes}:${f.seconds}`,
          ...liveRegion({ atomic: true }),
        };
      },
    },
    progress: {
      // Width is machine-owned in `attrs`; variants key fill state only.
      variants: (scope: ScopeLike) => ({
        running: scope.state === "running",
        paused: scope.state === "paused",
        idle: scope.state === "idle",
      }),
      attrs: (scope: ScopeLike) => ({
        id: scope.id("progress"),
        "data-state": scope.state,
        style: { width: `${(progressOf(scope.context) * 100).toFixed(3)}%` },
      }),
    },
    control: {
      attrs: (scope: ScopeLike) => ({
        id: scope.id("control"),
        "data-state": scope.state,
      }),
    },
  },
  slots: {
    item: {
      indexes: (context) =>
        showDays(context) ? UNITS_WITH_DAYS : UNITS_WITHOUT_DAYS,
      variants: (scope: SlotLike<Pick<TimerUnit, "type">>) => {
        const hidden = scope.slot.type === "days" &&
          timeOf(scope.context).days === 0;
        return { hidden, visible: !hidden };
      },
      attrs: (scope: SlotLike<Pick<TimerUnit, "type">>) => {
        const unit = scope.slot.type;
        const value = timeOf(scope.context)[unit];
        return {
          id: scope.id("item", unit),
          "data-state": scope.state,
          "data-type": unit,
          "data-value": value,
          ...(unit === "days" && value === 0 ? { hidden: true } : {}),
        };
      },
    },
    itemValue: {
      id: "item-value",
      indexes: (context) =>
        showDays(context) ? UNITS_WITH_DAYS : UNITS_WITHOUT_DAYS,
      attrs: (scope: SlotLike<Pick<TimerUnit, "type">>) => {
        const unit = scope.slot.type;
        return {
          id: scope.id("itemValue", unit),
          "data-state": scope.state,
          "data-type": unit,
        };
      },
    },
    itemLabel: {
      id: "item-label",
      indexes: (context) =>
        showDays(context) ? UNITS_WITH_DAYS : UNITS_WITHOUT_DAYS,
      attrs: (scope: SlotLike<Pick<TimerUnit, "type">>) => {
        const unit = scope.slot.type;
        return {
          id: scope.id("itemLabel", unit),
          "data-state": scope.state,
          "data-type": unit,
        };
      },
    },
    separator: {
      indexes: (context: TimerContext) =>
        showDays(context) ? UNITS_WITH_DAYS : UNITS_WITHOUT_DAYS,
      variants: (scope: SlotLike<TimerSeparator>) => {
        const unit = separatorAfter(scope.slot);
        const last = isLast(scope.slot);
        const hidden = last ||
          (unit === "days" && timeOf(scope.context).days === 0);
        return { last, hidden };
      },
      attrs: (scope: SlotLike<TimerSeparator>) => {
        const slot = scope.slot;
        const unit = separatorAfter(slot);
        const followsHiddenDays = unit === "days" &&
          timeOf(scope.context).days === 0;
        return {
          ...ariaHidden(true),
          "data-after": unit,
          hidden: followsHiddenDays || isLast(slot),
        };
      },
    },
    actionTrigger: {
      id: "action-trigger",
      indexes: () => ACTIONS,
      variants: (scope: SlotLike<TimerActionTrigger>) => {
        const action = actionOf(scope.slot);
        return {
          start: action === "start",
          pause: action === "pause",
          resume: action === "resume",
          reset: action === "reset",
          restart: action === "restart",
        };
      },
      attrs: (scope: SlotLike<TimerActionTrigger>) => {
        const action = actionOf(scope.slot);
        const running = scope.state === "running";
        const paused = scope.state === "paused";
        const ctx = scope.context;
        const atStart = ctx.countdown
          ? ctx.currentMs >= ctx.startMs
          : ctx.currentMs <= 0;
        const hidden = action === "start"
          ? running || paused
          : action === "pause"
          ? !running
          : action === "resume"
          ? !paused
          : action === "reset"
          ? atStart && !running && !paused
          : false;
        return {
          id: scope.id("actionTrigger", action),
          type: "button",
          "data-action": action,
          "data-state": scope.state,
          hidden,
          onClick: (event: MouseEvent): void => {
            if (event.defaultPrevented) return;
            scope.send({
              type: action === "start"
                ? "START"
                : action === "pause"
                ? "PAUSE"
                : action === "resume"
                ? "RESUME"
                : action === "reset"
                ? "RESET"
                : "RESTART",
            });
          },
        };
      },
    },
  },
  methods: {
    getUnits: {
      call: (context) => {
        return [...(showDays(context) ? UNITS_WITH_DAYS : UNITS_WITHOUT_DAYS)];
      },
    },
  },
  commands: {
    start: { event: () => ({ type: "START" }) },
    pause: { event: () => ({ type: "PAUSE" }) },
    resume: { event: () => ({ type: "RESUME" }) },
    reset: { event: () => ({ type: "RESET" }) },
    restart: { event: () => ({ type: "RESTART" }) },
  },
  readers: {
    running: { read: (_context, state) => state === "running" },
    paused: { read: (_context, state) => state === "paused" },
    time: { read: (context) => ({ ...timeOf(context) }) },
    formattedTime: { read: (context) => ({ ...formatTime(timeOf(context)) }) },
    progressPercent: { read: (context) => progressOf(context) },
  },
  events: {
    tick: {
      prop: "onTick",
      watch: () => [],
      detail: (watched: readonly unknown[]) => {
        const value = watched[0];
        return { value: typeof value === "number" ? value : 0 };
      },
      select: (event, _before, after: TimerContext, states) => {
        if (event.type !== "TICK" || states?.was !== "running") return null;
        const time = msToTime(after.currentMs);
        return {
          value: after.currentMs,
          time,
          formattedTime: formatTime(time),
        };
      },
    },
    complete: {
      prop: "onComplete",
      watch: () => [],
      detail: () => ({}),
      select: (event, _before, _after, states) => {
        if (
          event.type !== "TICK" || states?.was !== "running" ||
          states?.is !== "idle"
        ) return null;
        return {};
      },
    },
  },
} satisfies ComponentDef<
  TimerContext,
  TimerEvents,
  Record<string, unknown>,
  TimerArgs,
  TimerState
>;

export type TimerApi = ApiOf<typeof def>;
/** Timer for counting down or up with start, pause and reset controls. Includes root, area, progress, control and item/action slots. */
export const timer = defineComponent(def);
