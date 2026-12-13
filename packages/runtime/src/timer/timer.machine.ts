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
} from "@spinjs/runtime/runtime";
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

/**
 * Timer definition: the DOM contract as data.
 *
 * The clock is not here: a `use:autoplay` action on the root owns the
 * interval and reports `onTick`; the handler measures the span since the
 * last send (`settled` captures the epoch per bridge).
 */

/** One row of the display: the unit, its caption, and whether a separator
 * follows it. */
export interface TimerUnit {
  readonly type: TimePart;
  readonly label: string;
  readonly last: boolean;
}

/** An item part, as Zag types it: the unit the part renders. */
export interface TimerItem {
  readonly type: TimePart;
}

/** A separator part, addressed by the unit it follows so a hidden unit
 * leaves no dangling separator behind it. `last` hides the trailing
 * separator — `show=` on a second row root misplaces (framework bug), so
 * the bag owns it. */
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

/** A countdown runs from full to empty, a stopwatch from empty to full. A
 * targetless stopwatch stays at zero progress (Zag's default target is
 * zero). */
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

/** The clock's epoch per bridge: the tick's delta is the span since the
 * last send, and `settled` runs after every transmit. */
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

/** An action trigger's action: the five valid verbs. Anything else is a
 * host bug, refused loudly — never a silent default. */
const actionOf = (slot: unknown): TimerActionTrigger["action"] => {
  const action: unknown = isRecord(slot) ? slot["action"] : undefined;
  if (isAction(action)) return action;
  throw new Error(
    `[timer] Invalid action: ${
      typeof action === "string" ? action : ""
    }. Must be one of: ${Object.keys(VALID_ACTIONS).join(", ")}`,
  );
};

/** Canonical rows: the `for` iterates these identities, and a countdown
 * crossing a day boundary swaps which array (never which row) is live. */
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

/** The days row shows when the current time has one, or the run's
 * start/target reaches a day — both fixed for the run, so no mid-run row
 * flip. */
function showDays(context: TimerContext): boolean {
  const ctx = context;
  if (timeOf(context).days > 0) return true;
  const day = 86_400_000;
  return ctx.startMs >= day || (ctx.targetMs ?? 0) >= day;
}

const ACTIONS: readonly TimerActionTrigger[] = [
  { action: "start" },
  { action: "pause" },
  { action: "resume" },
  { action: "reset" },
  { action: "restart" },
];

/** Zag's `validActions`. */
const VALID_ACTIONS: Readonly<Record<string, true>> = {
  start: true,
  pause: true,
  resume: true,
  reset: true,
  restart: true,
};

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

  // The clock's epoch is the service's birth: an `autoStart` run's first
  // tick is measured from here, since no START send precedes it.
  // `settled` re-captures it after every transmit.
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
    // The bar's fill: the progress is the machine's geometry, so it rides
    // the bag's style object — the markup names no property. The bag
    // rebuilds when the fields it read move, so the state it carries
    // cannot go stale.
    progress: {
      // The fill's state is coarse: a run in progress, one held, or a fresh
      // clock. The width itself stays machine-owned in `attrs`; recipes key
      // colors or emphasis on these variants.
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
      // The days row has no digits until the run reaches it: the same
      // condition the bag's `hidden` attribute uses, exposed as a style
      // hook so a recipe can fold it into a part's own class.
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
          // The raw unit is data, not a style: a recipe that wants it
          // reads the attribute.
          "data-value": value,
          // A leading zero is a unit the run has not reached: the recipe
          // hides the days row rather than showing an empty one.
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
      // The trailing separator and one following a still-hidden days row
      // carry no text; `last` is named separately so a recipe can style the
      // final mark without restating the row's `last` flag.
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
      // The five verbs are distinct visuals even though they share one
      // slot: each trigger keys its own appearance on the action it sends.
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
        if (VALID_ACTIONS[action] !== true) {
          throw new Error(
            `[timer] Invalid action: ${action}. Must be one of: ${
              Object.keys(VALID_ACTIONS).join(", ")
            }`,
          );
        }
        const running = scope.state === "running";
        const paused = scope.state === "paused";
        // Reset hides only when there is nothing to reset (a fresh clock)
        // — never an empty control mid-run.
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
      // A tick only counts while running — a stray one on a paused or
      // finished clock is not counted.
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
      // Only a completing tick leaves `running` for `idle`; a pause goes to
      // `paused` and a reset does not end the run.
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
export const timer = defineComponent(def);
