import { type EventMap, interpret, type Machine, type Service } from "../machine/fsm/machine.ts";
import { computed, effect, scope, untrack } from "../core/signal.ts";
import {
  type AnyEvent,
  type ApiOf,
  type CommandFn,
  type ComponentDef,
  type CustomEventsOf,
  type DeepReadonly,
  type ReaderValue,
  type StateOf,
  dataAttr,
} from "./define.ts";

/** Snapshot a reader result for the host boundary: plain containers are copied and frozen (aliases and cycles preserved per snapshot); primitives and non-plain payloads (File, elements) pass through. */
function freezeSnapshot(value: unknown, seen = new Map<unknown, unknown>()): unknown {
  if (value === null || typeof value !== "object") return value;
  const hit = seen.get(value);
  if (hit !== undefined) return hit;
  if (Array.isArray(value)) {
    const copy: unknown[] = [];
    seen.set(value, copy);
    for (const entry of value) copy.push(freezeSnapshot(entry, seen));
    return Object.freeze(copy);
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  const copy: Record<string, unknown> = {};
  seen.set(value, copy);
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    copy[key] = freezeSnapshot(entry, seen);
  }
  return Object.freeze(copy);
}
import { focuser, ids, measurer } from "./ids.ts";
import { isRecord, resolveTwins } from "../props.ts";
import type { AttributeParser } from "../scope/element.ts";
import type { MachineDef } from "../index.ts";
import { classOf } from "../directives/bind.ts";
import type { ClassInput, PartStyleConfig } from "./define.ts";

/** Resolve a part style config against active variant predicates using `classOf` eviction. */
export function resolvePartStyle(
  style: PartStyleConfig<string> | undefined,
  variants: Record<string, boolean> | undefined,
): string | undefined {
  if (style === undefined) return undefined;
  const parts: ClassInput[] = [];
  if (style.base !== undefined) parts.push(style.base);
  if (variants !== undefined) {
    for (const [key, active] of Object.entries(variants)) {
      if (!active) continue;
      const entry = style[key];
      if (entry !== undefined) parts.push(entry);
    }
  }
  if (parts.length === 0) return undefined;
  const resolved = classOf(parts);
  return resolved.length > 0 ? resolved : undefined;
}

function isStyleConfig(
  value: unknown,
  variantsFn: ((view: never, arg?: unknown) => Record<string, boolean>) | undefined,
  view: unknown,
): value is PartStyleConfig<string> {
  if (!isRecord(value)) return false;
  let variantKeys: Record<string, boolean> | undefined;
  for (const key of Object.keys(value)) {
    if (key === "base") continue;
    if (variantsFn === undefined) return false;
    if (variantKeys === undefined) {
      try {
        variantKeys = variantsFn(view as never, undefined);
      } catch {
        return false;
      }
    }
    if (!Object.hasOwn(variantKeys, key)) return false;
  }
  return true;
}

function styleHasVariantKeys(style: PartStyleConfig<string>): boolean {
  for (const key of Object.keys(style)) {
    if (key !== "base") return true;
  }
  return false;
}

export function attachPartClass(
  bag: Record<string, unknown>,
  cls: string | undefined,
): Record<string, unknown> {
  if (cls === undefined) return bag;
  const existing = typeof bag["class"] === "string" ? bag["class"] : undefined;
  const merged = existing === undefined ? cls : classOf([existing, cls]);
  if (merged.length === 0) return bag;
  const copy = Object.defineProperties({}, Object.getOwnPropertyDescriptors(bag)) as Record<
    string,
    unknown
  >;
  copy["class"] = merged;
  return copy;
}
/**
 * The props the host actually wrote, as a predicate.
 * Controlled components live on the authored/written split: a host that
 * writes `value` owns it, and the element marks the write so the bridge can
 * tell a live prop from a coerced default.
 */
export function authoredProps(props: () => Record<string, unknown>): (name: string) => boolean {
  return (name) => {
    const predicate = props()["@@authored"];
    return typeof predicate === "function" ? predicate(name) : false;
  };
}

/** A callback prop, when the host wrote a function for it. */
export function pickCallback<T>(props: Record<string, unknown>, name: string): T | undefined {
  const value = props[name];
  return typeof value === "function" ? (value as T) : undefined;
}

/** A text prop, or empty when the host wrote anything else. */
export function textProp(raw: unknown): string {
  return typeof raw === "string" ? raw : "";
}

function applyContract(
  svc: Service<object, EventMap, string>,
  fields: Readonly<
    Record<
      string,
      {
        readonly event?: string | undefined;
        readonly parse?: ((raw: unknown) => unknown) | undefined;
      }
    >
  >,
  props: () => Record<string, unknown>,
  authored: (name: string) => boolean,
  cursor: Map<string, unknown>,
  send: (event: { type: string } & Record<string, unknown>) => void,
): {
  readonly moved: boolean;
  readonly events: readonly ({ type: string } & Record<string, unknown>)[];
} {
  if (Object.keys(fields).length === 0) return { moved: false, events: [] };
  const parsed = props();
  const context = svc.state.context as unknown as Record<string, unknown>;
  const events: ({ type: string } & Record<string, unknown>)[] = [];
  let moved = false;
  for (const [field, contract] of Object.entries(fields)) {
    const raw = parsed[field];
    if (raw === undefined || raw === null) continue;
    if (!authored(field)) continue;
    if (Object.is(cursor.get(field), raw)) continue;
    cursor.set(field, raw);
    if (contract.event === undefined) {
      const value = contract.parse === undefined ? raw : contract.parse(raw);
      // Through `setContext`, not a direct write: the field signals fire
      // only on commit, and a direct write bypasses them — the prop lands
      // in the context but no reader (getBlocks, data-empty) re-runs.
      if (context[field] !== value) {
        svc.setContext({ [field]: value } as Partial<object>);
        moved = true;
      }
      continue;
    }
    const event = { type: contract.event, [field]: raw };
    events.push(event);
    moved = true;
    send(event);
  }
  return { moved, events };
}

const sameWatch = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((value, index) => value === b[index]);

export type DefinedComponent<
  Api extends object,
  A = unknown,
  Events extends Record<string, CustomEvent> = Record<string, CustomEvent>,
  ElementCommands extends object = Record<string, (...args: never[]) => unknown>,
  ElementProps extends object = Record<string, never>,
  Ctrl = unknown,
> = ((args?: A) => Api) &
  Omit<MachineDef, "createBridge" | "commands"> & {
    readonly name: string;
    readonly fields: readonly string[];
    readonly elementProps: readonly string[];
    readonly commands: readonly string[];
    readonly viewCommands: readonly string[];
    readonly attributes?: Readonly<Record<string, AttributeParser>>;
    readonly __events?: Events;
    readonly __elementCommands?: ElementCommands;
    readonly createBridge: (
      props: () => Record<string, unknown>,
      root: () => Element,
      id: string,
    ) => { readonly api: Api; readonly controller: Ctrl; dispose(): void };
    readonly manifest: {
      readonly parts: readonly string[];
      readonly slots: readonly string[];
      readonly readers: readonly string[];
      readonly methods: readonly string[];
      readonly commands: readonly string[];
      readonly events: readonly string[];
    };
  };

type ElementPropsOf<D> = D extends { readonly elementProps?: infer E }
  ? NonNullable<E>
  : Record<string, never>;

type CommandsOf<D> = D extends { readonly commands?: infer C }
  ? NonNullable<C>
  : Record<string, never>;

/** Every command a def installs on its element as a method: view-tier commands for machines (event commands reach the host through the controller, never the element), every declared command for attach-backed defs. */
export type ElementCommandsOf<D> = D extends { readonly attach: unknown }
  ? { readonly [K in keyof CommandsOf<D> & string]: CommandFn<CommandsOf<D>[K]> }
  : {
      readonly [
        K in keyof CommandsOf<D> & string as CommandsOf<D>[K] extends {
          readonly view: (...args: never[]) => unknown;
        }
          ? K
          : never
      ]: CommandFn<CommandsOf<D>[K]>;
    };

type ReadersOf<D> = D extends { readonly readers?: infer R }
  ? NonNullable<R>
  : Record<string, never>;

/** The host-callable machine controller: immutable reader thunks and event-command sends for one bridge instance. */
export type MachineController<D> = {
  readonly state: {
    readonly [
      K in keyof ReadersOf<D> & string as ReadersOf<D>[K] extends { readonly view: true }
        ? never
        : K
    ]: () => DeepReadonly<ReaderValue<ReadersOf<D>[K]>>;
  } & ("state" extends keyof ReadersOf<D>
    ? Record<string, never>
    : { readonly state: () => StateOf<D> });
  readonly commands: {
    readonly [
      K in keyof CommandsOf<D> & string as CommandsOf<D>[K] extends {
        event: (...args: never[]) => unknown;
      }
        ? K
        : never
    ]: CommandFn<CommandsOf<D>[K]>;
  };
};

/** The controller type a defined component's bridges hand out. */
export type ControllerFor<D> =
  D extends DefinedComponent<any, any, any, any, any, infer C>
    ? C
    : D extends { createBridge: (...args: never[]) => { readonly controller: infer C } }
      ? C
      : never;

/** The props a defined component's element accepts: its declared inputs, typed by its factory args. */
export type SpinElementProps<D> =
  D extends DefinedComponent<any, infer A, any, any, infer EP>
    ? { [K in keyof EP]?: K extends keyof A ? A[K] : unknown }
    : {};

/** The CustomEvents a defined or controller def's element dispatches. */
export type SpinElementEvents<D> =
  D extends DefinedComponent<infer _Api, infer _A, infer Events>
    ? Events
    : D extends { readonly __events?: infer Events }
      ? Events extends Record<string, CustomEvent>
        ? Events
        : CustomEventsOf<D>
      : CustomEventsOf<D>;

/** Every command a defined component's element installs as a method. */
export type SpinElementCommands<D> = D extends DefinedComponent<any, any, any, infer VC> ? VC : {};

/** Bridge for attach-backed components: the attach api is the template surface, unchanged. */
function createAttachBridge(
  attach: (el: Element) => object,
  root: () => Element,
): { readonly api: object; readonly controller: unknown; dispose(): void } {
  let apiCache: Record<string, unknown> | undefined;
  const apiOf = (): Record<string, unknown> =>
    (apiCache ??= attach(root()) as Record<string, unknown>);
  return {
    api: new Proxy({} as Record<string, unknown>, {
      get: (_target, key) => Reflect.get(apiOf(), key as string),
      has: (_target, key) => Reflect.has(apiOf(), key as string),
      ownKeys: () => Reflect.ownKeys(apiOf()),
      getOwnPropertyDescriptor: (_target, key) => {
        const descriptor = Reflect.getOwnPropertyDescriptor(apiOf(), key as string);
        return descriptor === undefined ? undefined : { ...descriptor, configurable: true };
      },
    }) as object,
    dispose: (): void => {},
    get controller(): unknown {
      throw new Error("[spin] cannot expose a platform controller as a machine");
    },
  };
}

export function defineComponent<const D extends ComponentDef<any, any, any, any, any, any, any>>(
  def: D,
): D extends ComponentDef<infer _C, infer _E, infer _P, infer A, infer _S, any, any>
  ? DefinedComponent<
      ApiOf<D>,
      A,
      CustomEventsOf<D>,
      ElementCommandsOf<D>,
      ElementPropsOf<D>,
      MachineController<D>
    >
  : never;
export function defineComponent<
  C extends object,
  E extends EventMap,
  Api extends object,
  A = unknown,
  S extends string = string,
  Events extends Record<string, CustomEvent> = Record<string, CustomEvent>,
>(def: ComponentDef<C, E, Record<string, unknown>, A, S>): DefinedComponent<Api, A, Events>;
export function defineComponent(
  def: ComponentDef<object, EventMap, Record<string, unknown>, unknown, string>,
  // deno-lint-ignore no-explicit-any
): DefinedComponent<object, unknown, any, any, any, any> {
  const segments = new Map<string, string>();
  for (const [key, partDef] of Object.entries(def.parts)) {
    segments.set(key, partDef.id ?? key);
  }
  for (const [key, slotDef] of Object.entries(def.slots ?? {})) {
    segments.set(key, slotDef.id ?? key);
  }
  const createBridge = (
    props: () => Record<string, unknown>,
    root: () => Element = () => {
      throw new Error("[spin] bridge needs a root element");
    },
    id: string,
  ): { readonly api: object; dispose(): void } => {
    if (def.attach !== undefined) return createAttachBridge(def.attach.attach, root);
    if (def.machine === undefined) {
      throw new Error(`[spin] ${def.name} has no machine`);
    }
    const owner = scope();
    const lastContract = new Map<string, unknown>();
    const lastWatched = new Map<string, readonly unknown[]>();
    const authored = authoredProps(props);
    const names = ids(def.name, id);
    const resolveId = (part: string, slot?: unknown): string =>
      names(segments.get(part) ?? part, slot);
    const focusPart = focuser(names);
    const measurePart = measurer(names);
    let machine: Machine<object, EventMap, string> | undefined;
    const machineOf = (): Machine<object, EventMap, string> => {
      if (machine !== undefined) return machine;
      const resolved = resolveTwins(props(), authored);
      const args = (def.args === undefined ? resolved : def.args(resolved)) as never;
      machine = (def.machine as NonNullable<typeof def.machine>)(args, authored);
      return machine;
    };

    const refresh = (svc: Service<object, EventMap, string>): boolean => {
      if (def.scalars === undefined && def.scalarsOf === undefined) {
        return false;
      }
      const parsed = props();
      const writable = svc.state.context as unknown as Record<string, unknown>;
      const patch: Record<string, unknown> = {};
      if (def.scalarsOf !== undefined) {
        const merge = def.scalarsOf(parsed, authored);
        for (const [key, value] of Object.entries(merge)) {
          if (writable[key] !== value) patch[key] = value;
        }
      } else {
        for (const name of def.scalars ?? []) {
          if (parsed[name] === null || parsed[name] === undefined) continue;
          if (writable[name] !== parsed[name]) patch[name] = parsed[name];
        }
      }
      if (Object.keys(patch).length === 0) return false;
      svc.setContext(patch as Partial<object>);
      return true;
    };

    const readCallbacks = (): Record<string, (...args: readonly unknown[]) => void> => {
      const raw = props();
      const out: Record<string, (...args: readonly unknown[]) => void> = {};
      for (const event of Object.values(def.events)) {
        const found = pickCallback<(...args: readonly unknown[]) => void>(raw, event.prop);
        if (found !== undefined) out[event.prop] = found;
      }
      return out;
    };

    const notify = (
      svc: Service<object, EventMap, string>,
      callbacks: Record<string, (...args: readonly unknown[]) => void>,
      kind: "move" | "commit",
      event: ({ type: string } & Record<string, unknown>) | undefined,
      beforeSnapshot: { context: object; state: string } | undefined,
      parsed: Record<string, unknown>,
      source?: string,
    ): void => {
      const context = svc.state.context;
      const state = svc.state.value;
      for (const [name, defEvent] of Object.entries(def.events)) {
        if (defEvent.on === "commit" && kind !== "commit") continue;
        const watched = defEvent.watch(context, state);
        const last = lastWatched.get(name);
        lastWatched.set(name, watched);
        if (defEvent.select !== undefined) {
          const before = beforeSnapshot?.context;
          if (event === undefined || before === undefined) continue;
          const beforeState = beforeSnapshot?.state ?? state;
          const payload = defEvent.select(
            event,
            before,
            context,
            {
              was: beforeState,
              is: state,
            },
            source,
          );
          if (payload !== null) {
            if (Array.isArray(payload)) {
              for (const report of payload) callbacks[defEvent.prop]?.(report);
            } else callbacks[defEvent.prop]?.(payload);
          }
          continue;
        }
        if (defEvent.on !== "commit" && last !== undefined && sameWatch(last, watched)) {
          continue;
        }
        callbacks[defEvent.prop]?.(defEvent.detail(watched, event, parsed, context));
      }
    };

    let service: Service<object, EventMap, string> | undefined;

    const transmit = (
      event: { type: string } & Record<string, unknown>,
    ): {
      readonly svc: Service<object, EventMap, string>;
      readonly before: { context: object; state: string };
    } => {
      const svc = ensureService();
      refresh(svc);
      const before = {
        context: { ...svc.state.context },
        state: svc.state.value,
      };
      svc.send(event as never);
      def.settled?.({
        event: event as AnyEvent,
        before,
        after: { context: svc.state.context, state: svc.state.value },
        props: props(),
        root,
        id: resolveId,
        focus: focusPart,
        measure: measurePart,
        send: (report: AnyEvent): void => send(report as never),
      });
      return { svc, before };
    };

    const send = (event: { type: string } & Record<string, unknown>): void => {
      const { svc, before } = transmit(event);
      notify(
        svc,
        readCallbacks(),
        def.commitEvents?.includes(event.type) === true ? "commit" : "move",
        event,
        before,
        props(),
      );
    };

    const ensureService = (): Service<object, EventMap, string> => {
      if (service !== undefined) return service;
      const startState = typeof def.start === "function" ? def.start(props(), authored) : def.start;
      service = owner.run(() => {
        const svc = interpret(machineOf()).start(startState);
        refresh(svc);
        return svc;
      });
      for (const event of def.establish?.(props(), authored) ?? []) {
        transmit(event as { type: string } & Record<string, unknown>);
      }
      notify(service, {}, "move", undefined, undefined, props());
      return service;
    };

    const dispatch = (event: { type: string } & Record<string, unknown>): void => {
      send(
        (def.dispatch !== undefined ? def.dispatch(event, props()) : event) as {
          type: string;
        } & Record<string, unknown>,
      );
    };

    let disposed = false;

    let api: Record<string, unknown> | undefined;
    let mounted = false;

    const ensureConnect = (): Record<string, unknown> => {
      if (api !== undefined) return api;
      const svc = ensureService();
      const built: Record<string, unknown> = {};

      for (const [name, command] of Object.entries(def.commands)) {
        if (command.view !== undefined) {
          const view = command.view;
          built[name] = (...args: readonly unknown[]) =>
            view({
              args,
              id: resolveId,
              focus: focusPart,
              measure: measurePart,
              root,
            });
          continue;
        }
        const toEvent = command.event;
        built[name] = (...args: readonly unknown[]) =>
          dispatch(
            toEvent(args, svc.state.context, resolveId) as { type: string } & Record<
              string,
              unknown
            >,
          );
      }

      for (const [name, reader] of Object.entries(def.readers ?? {})) {
        Object.defineProperty(built, name, {
          get: () => reader.read(svc.state.context, svc.state.value, props(), root),
          enumerable: true,
        });
      }

      if (def.readers?.["state"] === undefined) {
        Object.defineProperty(built, "state", {
          get: () => svc.state.value,
          enumerable: true,
        });
      }

      for (const [name, method] of Object.entries(def.methods ?? {})) {
        built[name] = (...args: readonly unknown[]) =>
          method.call(svc.state.context, svc.state.value, args, props(), resolveId);
      }

      const liveProps = new Proxy({} as Record<string, unknown>, {
        get: (_target, key) => props()[key as string],
        has: (_target, key) => typeof key === "string" && key in props(),
      });

      const viewFor = (slot?: unknown): Record<string, unknown> => {
        const view: Record<string, unknown> = {
          props: liveProps,
          context: svc.state.context,
          root,
          id: resolveId,
          measure: measurePart,
          send: dispatch,
          attr: dataAttr,
          slot,
        };
        Object.defineProperty(view, "state", {
          get: () => svc.state.value,
          enumerable: true,
        });
        return view;
      };

      const baseView = viewFor(undefined);
      const zeroArgBags = new Map<string, () => Record<string, unknown>>();

      for (const [part, partDef] of Object.entries(def.parts)) {
        const cap = `${part[0]?.toUpperCase() ?? ""}${part.slice(1)}`;
        const segment = partDef.id ?? part;
        const buildPart = (...callArgs: readonly unknown[]): Record<string, unknown> => {
          let raw: unknown;
          let style: PartStyleConfig<string> | undefined;
          if (callArgs.length >= 2) {
            raw = callArgs[0];
            style = callArgs[1] as PartStyleConfig<string> | undefined;
          } else if (callArgs.length === 1) {
            const first = callArgs[0];
            if (isStyleConfig(first, partDef.variants as never, baseView)) {
              style = first;
            } else {
              raw = first;
            }
          }
          if (raw === undefined) {
            let cached = zeroArgBags.get(part);
            if (cached === undefined) {
              const run = computed(() => ({
                id: resolveId(part === "root" ? "" : part),
                "data-scope": def.name,
                "data-part": segment,
                ...(partDef.attrs === undefined ? {} : partDef.attrs(baseView as never, undefined)),
              }));
              cached = () => run();
              zeroArgBags.set(part, cached);
            }
            const bag = cached();
            if (style === undefined) return bag;
            const variants =
              partDef.variants !== undefined && styleHasVariantKeys(style)
                ? partDef.variants(baseView as never, undefined)
                : undefined;
            return attachPartClass(bag, resolvePartStyle(style, variants));
          }
          const stamped = {
            id: resolveId(part === "root" ? "" : part),
            "data-scope": def.name,
            "data-part": segment,
          };
          const view = viewFor(raw);
          const bag =
            partDef.attrs === undefined
              ? stamped
              : {
                  ...stamped,
                  ...partDef.attrs(view as never, raw as never),
                };
          if (style === undefined) return bag;
          const variants =
            partDef.variants !== undefined && styleHasVariantKeys(style)
              ? partDef.variants(view as never, raw as never)
              : undefined;
          return attachPartClass(bag, resolvePartStyle(style, variants));
        };
        built[cap] = buildPart;
      }

      for (const [slotName, slotDef] of Object.entries(def.slots ?? {})) {
        const cap = `${slotName[0]?.toUpperCase() ?? ""}${slotName.slice(1)}`;
        const segment = slotDef.id ?? slotName;
        const buildSlot = (
          slot: unknown,
          ...callArgs: readonly unknown[]
        ): Record<string, unknown> => {
          const view = viewFor(slot);
          const argOrStyle = callArgs[0];
          const hasExplicitStyle = callArgs.length >= 2;
          const attrArg = hasExplicitStyle ? argOrStyle : undefined;
          const style = (
            hasExplicitStyle
              ? callArgs[1]
              : isStyleConfig(argOrStyle, slotDef.variants as never, view)
                ? argOrStyle
                : undefined
          ) as PartStyleConfig<string> | undefined;
          const attrs = slotDef.attrs(view as never, attrArg as never);
          const bag =
            slotDef.stamp === false
              ? attrs
              : {
                  "data-scope": def.name,
                  "data-part": segment,
                  ...attrs,
                };
          if (style === undefined) return bag;
          const variants =
            slotDef.variants !== undefined && styleHasVariantKeys(style)
              ? slotDef.variants(view as never, attrArg as never)
              : undefined;
          return attachPartClass(bag, resolvePartStyle(style, variants));
        };
        built[cap] = buildSlot;
        const indexesMemo = computed(() => slotDef.indexes(svc.state.context as never, props()));
        built[`get${cap}Indexes`] = () => indexesMemo();
      }

      api = built;
      if (!mounted) {
        mounted = true;
        def.mounted?.({
          props: props(),
          root,
          id: resolveId,
          focus: focusPart,
          measure: measurePart,
        });
      }
      return api;
    };

    owner.run(() =>
      effect(() => {
        props();
        untrack(() => {
          const svc = ensureService();
          const beforeContext = {
            context: { ...svc.state.context },
            state: svc.state.value,
          };
          refresh(svc);
          const syncResult = applyContract(
            svc,
            machineOf().fields,
            props,
            authored,
            lastContract,
            (event) => transmit(event as { type: string } & Record<string, unknown>),
          );
          const parsed = props();
          const reconciled: ({ type: string } & Record<string, unknown>)[] = [];
          const derivedMoved =
            def.reconcile?.({
              context: svc.state.context as never,
              state: svc.state.value as never,
              parsed,
              authored,
              send: (event) => {
                const typed = event as { type: string } & Record<string, unknown>;
                reconciled.push(typed);
                transmit(typed);
              },
            }) ?? false;

          const kindOf = (type: string): "move" | "commit" =>
            def.commitEvents?.includes(type) === true ? "commit" : "move";

          for (const event of syncResult.events) {
            notify(
              svc,
              readCallbacks(),
              kindOf(event.type as string),
              event as { type: string } & Record<string, unknown>,
              beforeContext,
              props(),
            );
          }
          if (reconciled.length > 0) {
            const last = reconciled[reconciled.length - 1];
            if (last !== undefined) {
              notify(
                svc,
                readCallbacks(),
                kindOf(last.type),
                last,
                beforeContext,
                props(),
                "reconcile",
              );
            }
          }
          if (syncResult.events.length === 0 && reconciled.length === 0 && derivedMoved) {
            notify(svc, readCallbacks(), "commit", undefined, beforeContext, props());
          }
        });
      }),
    );

    const proxy = new Proxy({} as Record<string, unknown>, {
      get: (_target, key) => Reflect.get(ensureConnect(), key as string),
      has: (_target, key) => Reflect.has(ensureConnect(), key as string),
      ownKeys: () => Reflect.ownKeys(ensureConnect()),
      getOwnPropertyDescriptor: (_target, key) => {
        const descriptor = Reflect.getOwnPropertyDescriptor(ensureConnect(), key as string);
        if (descriptor === undefined) return undefined;
        return { ...descriptor, configurable: true };
      },
    });

    const EMPTY_PROPS: Record<string, unknown> = Object.freeze({});
    let controllerCache: unknown;
    const buildController = (): unknown => {
      const built = ensureConnect() as Record<string, unknown>;
      const assertAlive = (): void => {
        if (disposed) throw new Error("[spin] machine instance disposed");
      };
      const state: Record<string, unknown> = {};
      for (const [name, reader] of Object.entries(def.readers ?? {})) {
        if (reader.view === true) continue;
        state[name] = () => {
          assertAlive();
          return freezeSnapshot(
            reader.read(
              ensureService().state.context,
              ensureService().state.value,
              EMPTY_PROPS,
              undefined,
            ),
          );
        };
      }
      if (def.readers?.["state"] === undefined) {
        state["state"] = () => {
          assertAlive();
          return ensureService().state.value;
        };
      }
      const commands: Record<string, unknown> = {};
      for (const name of Object.keys(def.commands)) {
        if (def.commands[name]!.view !== undefined) continue;
        const fn = built[name] as (...args: readonly unknown[]) => void;
        commands[name] = (...args: readonly unknown[]) => {
          assertAlive();
          return fn(...args);
        };
      }
      return Object.freeze({
        state: Object.freeze(state),
        commands: Object.freeze(commands),
      });
    };

    const bridge: Record<string, unknown> = {
      api: proxy as object,
      dispose: (): void => {
        if (disposed) return;
        disposed = true;
        service?.stop();
        owner.dispose();
      },
    };
    Object.defineProperty(bridge, "controller", {
      enumerable: true,
      get: () => (controllerCache ??= buildController()),
    });
    return bridge as unknown as {
      readonly api: object;
      readonly controller: unknown;
      dispose(): void;
    };
  };

  const events: Record<string, { on: string; detail: (change: unknown) => unknown }> = {};
  for (const [name, event] of Object.entries(def.events)) {
    events[name] = {
      on: event.prop,
      detail: (change: unknown) => change,
    };
  }

  // Declared inputs only: registration never writes context (scalars and
  // machine fields own writes). Callback props keep accessors so a host
  // assignment lands in the same store, without an attribute parser.
  const fieldSet = new Set<string>(Object.keys(def.elementProps ?? {}));
  for (const event of Object.values(def.events)) fieldSet.add(event.prop);
  const attributes: Record<string, AttributeParser> = {};
  for (const [key, parser] of Object.entries(def.elementProps ?? {})) {
    if (parser !== null) attributes[key] = parser;
  }

  const manifest = {
    parts: def.attach?.parts ?? Object.keys(def.parts),
    slots: Object.keys(def.slots ?? {}),
    readers:
      def.attach !== undefined
        ? [...(def.attach.readers ?? [])]
        : [...Object.keys(def.readers ?? {}), "state"],
    methods: def.attach?.methods ?? Object.keys(def.methods ?? {}),
    commands: def.attach?.commands ?? Object.keys(def.commands ?? {}),
    events: Object.keys(def.events ?? {}),
  };

  const component = (_args?: unknown): never => {
    throw new Error(
      `[spin] ${def.name}() is a <script> binding compiled by spin-components; use ${def.name}.createBridge() for imperative bridges`,
    );
  };
  Object.defineProperty(component, "name", { value: def.name });

  return Object.assign(component, {
    fields: [...fieldSet],
    elementProps: Object.keys(def.elementProps ?? {}),
    attributes,
    createBridge,
    commands: def.attach?.commands ? [...def.attach.commands] : Object.keys(def.commands),
    viewCommands: def.attach?.commands
      ? [...def.attach.commands]
      : Object.keys(def.commands).filter((name) => def.commands[name]!.view !== undefined),
    events,
    manifest,
    // deno-lint-ignore no-explicit-any
  }) as any;
}
