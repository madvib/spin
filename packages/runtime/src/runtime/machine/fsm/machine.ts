/** Config-first FSM forked from @xstate/fsm 2.1.0 (MIT, © Stately); headless — no props, markup, or DOM. */

import { batch, signal, type Signal, untrack } from "../../core/signal.ts";

/** Any event object: a discriminant type plus any payload. */
export type EventObject = { type: string } & Record<string, unknown>;

/** Event names mapped to payloads; an `on` key narrows its event. */
export type EventMap = object;

/** String keys of an event map (an interface has no index signature). */
export type EventNames<TMap extends EventMap> = Extract<keyof TMap, string>;

/** Discriminant `TName` plus `TMap[TName]`'s payload. */
export type EventOf<TMap extends EventMap, TName extends EventNames<TMap>> =
  TName extends EventNames<TMap>
    ? { readonly type: TName } & TMap[TName & keyof TMap]
    : never;

/** Every event of a map, as the union a service sends. */
export type EventUnion<TMap extends EventMap> = {
  [TName in EventNames<TMap>]: EventOf<TMap, TName>;
}[EventNames<TMap>];

/** The name of an event of a map. */
export type EventName<TMap extends EventMap> = EventNames<TMap>;

/** The state a service holds: a value, the context, and what it matches. */
export interface State<
  TContext extends object,
  TState extends string = string,
> {
  readonly value: TState;
  readonly context: TContext;
  readonly matches: (value: string) => boolean;
}

/** A transition target: a state name, or a record with an optional target. */
export type Transition<
  TContext extends object,
  TEvent,
  TState extends string = string,
> =
  | TState
  | {
    readonly target?: TState;
    readonly cond?: (context: TContext, event: TEvent) => boolean;
    readonly assign?:
      | Assign<TContext, TEvent>
      | readonly Assign<TContext, TEvent>[];
  };

/** A context write: a pure transform of the context. */
export type Assign<TContext extends object, TEvent> = (
  context: TContext,
  event: TEvent,
) => Partial<TContext>;

/** A context write narrowed to one or more event names of a map. */
export type AssignFor<
  TContext extends object,
  TEventMap extends EventMap,
  TName extends EventNames<TEventMap> = EventNames<TEventMap>,
> = (context: TContext, event: EventOf<TEventMap, TName>) => Partial<TContext>;

/** A transition guard narrowed to one or more event names of a map. */
export type GuardFor<
  TContext extends object,
  TEventMap extends EventMap,
  TName extends EventNames<TEventMap> = EventNames<TEventMap>,
> = (context: TContext, event: EventOf<TEventMap, TName>) => boolean;

/** Per-event transitions; each key narrows its event. */
export type Transitions<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
> = {
  readonly [TName in EventNames<TEventMap>]?:
    | Transition<TContext, EventOf<TEventMap, TName>, TState>
    | readonly Transition<TContext, EventOf<TEventMap, TName>, TState>[];
};

/**
 * A state's entry or exit: a context write, or the `{ assign }` form a
 * spec writes when it names a shared body.
 */
export type Entry<TContext extends object, TEvent extends object> =
  | Assign<TContext, TEvent>
  | { readonly assign: Assign<TContext, TEvent> };

export interface Config<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
> {
  readonly id?: string;
  readonly initial: TState;
  readonly context?: TContext;
  /** Root handlers, shadowed per event by state handlers. */
  readonly on?: Transitions<TContext, TEventMap, TState>;
  readonly states: Readonly<
    Record<
      string,
      {
        readonly entry?: readonly Entry<TContext, EventUnion<TEventMap>>[];
        readonly exit?: readonly Entry<TContext, EventUnion<TEventMap>>[];
        readonly on?: Transitions<TContext, TEventMap, TState>;
      }
    >
  >;
}

export type FieldsContract<
  TContext extends object,
  TEventMap extends EventMap,
> =
  & {
    readonly [K in Extract<keyof TContext, string>]?: FieldContract<TEventMap>;
  }
  & Readonly<Record<string, FieldContract<TEventMap>>>;

export interface Machine<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
> {
  readonly config: Config<TContext, TEventMap, TState>;
  /** Host-writable fields and the event each write carries. */
  readonly fields: FieldsContract<TContext, TEventMap>;
  readonly initialState: State<TContext, TState>;
  transition(
    state: TState | State<TContext, TState>,
    event: EventUnion<TEventMap>,
  ): State<TContext, TState>;
}

export interface Service<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
> {
  send(event: EventUnion<TEventMap>): void;
  /** Merge a patch into the context; subscribers see the new object. */
  setContext(patch: Partial<TContext>): void;
  /** (Re)start at `state` (default: initial), running its entry actions. */
  start(
    state?: TState | State<TContext, TState>,
  ): Service<TContext, TEventMap, TState>;
  stop(): Service<TContext, TEventMap, TState>;
  readonly state: State<TContext, TState>;
  readonly stopped: boolean;
}

const INIT = { type: "xstate.init" } as const;

function stateOf<TContext extends object, TState extends string = string>(
  value: TState,
  context: TContext,
): State<TContext, TState> {
  return { value, context, matches: (v) => v === value };
}

/** `Array.isArray` does not narrow a readonly array, so the test is named. */
function isList<T>(value: T | readonly T[]): value is readonly T[] {
  return Array.isArray(value);
}

interface Candidate<C extends object, E, S extends string = string> {
  readonly target: S | undefined;
  readonly cond: ((context: C, event: E) => boolean) | undefined;
  readonly assign: Assign<C, E> | readonly Assign<C, E>[] | undefined;
}

const EMPTY: readonly never[] = [];

function normalize<C extends object, E, S extends string = string>(
  entry: Transition<C, E, S> | readonly Transition<C, E, S>[] | undefined,
): readonly Candidate<C, E, S>[] {
  if (entry === undefined) return EMPTY as readonly Candidate<C, E, S>[];
  const list = isList(entry) ? entry : [entry];
  // Malformed (JS-authored) candidates are skipped, never dereferenced.
  return list.flatMap((candidate) => {
    if (typeof candidate === "string") {
      return [{ target: candidate, cond: undefined, assign: undefined }];
    }
    if (candidate === null || typeof candidate !== "object") return [];
    return [{ target: candidate.target, cond: candidate.cond, assign: candidate.assign }];
  });
}

function isMatch<C extends object, E>(
  candidate: Candidate<C, E>,
  ctx: C,
  event: E,
): boolean {
  return candidate.cond === undefined || candidate.cond(ctx, event);
}

/** Apply assigns in order; each sees the context the previous one wrote. Malformed entries are skipped. */
function fold<TContext extends object, TEvent extends object>(
  assigns: readonly Entry<TContext, TEvent>[] | undefined,
  startContext: TContext,
  event: TEvent,
): TContext {
  if (assigns === undefined || startContext === undefined || startContext === null) return startContext;
  let context = startContext;
  for (const entry of assigns) {
    const assign = typeof entry === "function" ? entry : entry?.assign;
    if (typeof assign !== "function") continue;
    context = { ...context, ...assign(context, event) };
  }
  return context;
}

export interface MachineSpec<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
> {
  readonly id?: string;
  /** Own defaults; no host prop reaches this. */
  readonly context: TContext;
  readonly initial: NoInfer<TState>;
  readonly on?: Transitions<TContext, TEventMap, NoInfer<TState>>;
  readonly states: Readonly<
    Record<
      TState,
      {
        readonly entry?: readonly Entry<TContext, EventUnion<TEventMap>>[];
        readonly exit?: readonly Entry<TContext, EventUnion<TEventMap>>[];
        readonly on?: Transitions<TContext, TEventMap, NoInfer<TState>>;
      }
    >
  >;
  /** Host-writable fields: `event` reported through the machine, silent via `parse`. Unnamed fields are unwritable by hosts. */
  readonly fields?: FieldsContract<TContext, TEventMap>;
}

/** `event`: the write is reported as that event. No `event`: silent, shaped by `parse`. */
export interface FieldContract<TEventMap extends EventMap> {
  readonly event?: EventUnion<TEventMap>["type"];
  readonly parse?: (raw: unknown) => unknown;
}

export function createMachine<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
>(
  spec: MachineSpec<TContext, TEventMap, TState>,
): Machine<TContext, TEventMap, TState> {
  type Table = Map<string, readonly Candidate<TContext, EventUnion<TEventMap>, TState>[]>;
  const compile = (on: Transitions<TContext, TEventMap, TState> | undefined): Table => {
    const table: Table = new Map();
    for (const [name, entry] of Object.entries(on ?? {})) {
      table.set(name, normalize(entry as Transition<TContext, EventUnion<TEventMap>, TState> | readonly Transition<TContext, EventUnion<TEventMap>, TState>[]));
    }
    return table;
  };
  const config: Config<TContext, TEventMap, TState> = {
    ...(spec.id === undefined ? {} : { id: spec.id }),
    initial: spec.initial,
    context: spec.context,
    ...(spec.on === undefined ? {} : { on: spec.on }),
    states: spec.states ?? {},
  };
  const rootTable = compile(spec.on);
  const stateTables = new Map<string, Table>();
  for (const [stateName, stateDef] of Object.entries(spec.states ?? {}) as [string, { readonly on?: Transitions<TContext, TEventMap, TState> } | null][]) {
    stateTables.set(stateName, compile(stateDef?.on));
  }
  const initial = fold(
    config.states[config.initial]?.entry,
    config.context ?? ({} as TContext),
    INIT as unknown as EventUnion<TEventMap>,
  );

  return {
    config,
    fields: spec.fields ?? {},
    initialState: {
      value: config.initial,
      context: initial,
      matches: (v) => v === config.initial,
    },
    transition(stateOrValue, eventOrType): State<TContext, TState> {
      const event = eventOrType;
      const from = typeof stateOrValue === "string"
        ? stateOf(stateOrValue, config.context ?? ({} as TContext))
        : (stateOrValue ?? stateOf(config.initial, config.context ?? ({} as TContext)));
      const current = from.value;
      const ctx = from.context ?? (config.context ?? ({} as TContext));
      const name = event?.type;
      if (typeof name !== "string") return stateOf(current, ctx);
      const stateDef = config.states[current];
      const empty = EMPTY as readonly Candidate<TContext, EventUnion<TEventMap>, TState>[];
      // State tier first, then root; absent states still inherit root.
      const tiers = [stateTables.get(current)?.get(name) ?? empty, rootTable.get(name) ?? empty];
      const applyAssign = (
        assign: Candidate<TContext, EventUnion<TEventMap>, TState>["assign"],
        start: TContext,
      ): TContext =>
        fold(
          assign === undefined ? undefined : (isList(assign) ? assign : [assign]),
          start,
          event as EventOf<TEventMap, EventName<TEventMap>>,
        );
      for (const list of tiers) {
        for (const candidate of list) {
          const { target, assign } = candidate;
          if (!isMatch(candidate, ctx, event)) continue;
          if (target === undefined) {
            return { value: current, context: applyAssign(assign, ctx), matches: (v) => v === current };
          }
          const nextDef = config.states[target];
          const written = applyAssign(assign, fold(stateDef?.exit, ctx, event));
          return {
            value: target,
            context: fold(nextDef?.entry, written, event),
            matches: (v) => v === target,
          };
        }
      }
      return stateOf(current, ctx);
    },
  };
}

export function interpret<
  TContext extends object,
  TEventMap extends EventMap,
  TState extends string = string,
>(
  machine: Machine<TContext, TEventMap, TState>,
): Service<TContext, TEventMap, TState> {
  let rawState: TState = machine.initialState.value;
  let rawContext: TContext = { ...machine.initialState.context };
  let stopped = false;

  const stateSig = signal<TState>(rawState);
  const fieldSignals = new Map<string, Signal<unknown>>();
  const reactiveContext = {} as TContext;

  const ensureField = (key: string, initialValue: unknown): Signal<unknown> => {
    let sig = fieldSignals.get(key);
    if (sig !== undefined) return sig;
    sig = signal<unknown>(initialValue);
    fieldSignals.set(key, sig);
    Object.defineProperty(reactiveContext, key, {
      enumerable: true,
      configurable: true,
      get() {
        return sig!();
      },
      set(next: unknown) {
        const rec = rawContext as Record<string, unknown>;
        if (!Object.is(rec[key], next)) {
          rec[key] = next;
          sig!(next);
        }
      },
    });
    return sig;
  };

  for (const [key, val] of Object.entries(rawContext as Record<string, unknown>)) {
    ensureField(key, val);
  }

  const commitState = (nextValue: TState, nextContext: TContext): void => {
    batch(() => {
      if (nextValue !== rawState) {
        rawState = nextValue;
        stateSig(nextValue);
      }
      const prevRec = rawContext as Record<string, unknown>;
      const nextRec = nextContext as Record<string, unknown>;
      rawContext = { ...nextContext };
      for (const key of Object.keys(prevRec)) {
        if (!(key in nextRec)) {
          fieldSignals.delete(key);
          delete (reactiveContext as Record<string, unknown>)[key];
        }
      }
      for (const key of Object.keys(nextRec)) {
        const val = nextRec[key];
        const sig = fieldSignals.get(key);
        if (sig === undefined) {
          ensureField(key, val);
        } else if (!Object.is(prevRec[key], val)) {
          sig(val);
        }
      }
    });
  };

  const stateView: State<TContext, TState> = {
    get value(): TState {
      return stateSig();
    },
    get context(): TContext {
      return reactiveContext;
    },
    matches: (v: string): boolean => stateSig() === v,
  };

  const service: Service<TContext, TEventMap, TState> = {
    setContext(patch) {
      commitState(rawState, { ...rawContext, ...patch });
    },
    send(event) {
      if (stopped) return;
      const next = untrack(() =>
        machine.transition(
          { value: rawState, context: rawContext, matches: (v) => v === rawState },
          event,
        )
      );
      commitState(next.value, next.context);
    },
    start(next) {
      stopped = false;
      if (next !== undefined) {
        const value = typeof next === "string" ? next : next?.value;
        if (typeof value !== "string") return service;
        const context = typeof next === "string"
          ? machine.initialState.context
          : (next.context ?? machine.initialState.context);
        const seeded = fold(
          machine.config.states[value]?.entry,
          context,
          INIT as unknown as EventUnion<TEventMap>,
        );
        commitState(value, seeded);
      } else {
        commitState(machine.initialState.value, machine.initialState.context);
      }
      return service;
    },
    stop() {
      stopped = true;
      return service;
    },
    get state() {
      return stateView;
    },
    get stopped() {
      return stopped;
    },
  };
  return service;
}
