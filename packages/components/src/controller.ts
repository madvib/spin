import { controllerOf, type SpinController } from "@spinjs/components/runtime";
import { effect, scope, signal } from "@spinjs/components/runtime";
import type { ControllerDef, DefinedComponent } from "@spinjs/components/runtime";

/**
 * The app-controller surface: `{ commands, state, ref, subscribe }`, for whichever
 * component the host is holding.
 *
 * A component owns its state — a machine does, or the platform does behind a
 * thin adapter. This handle does not care which: it is the instrument the
 * host's app controller uses to reach it, through the same context markup
 * consumes. Nothing here owns state, and nothing here re-implements the
 * element — the host already has the element; this is what you can DO with
 * it.
 *
 * Props and events live on the element itself — the host writes `prop:*` and
 * reads `on:*` with no handle in between. `commands` and `state` resolve
 * through the component's registered controller, which exists once it has
 * connected; before then commands are safe no-ops and unknown state keys
 * read `undefined`, and after they are the component's own surface.
 */

/** Any element locator: the element now, or a read of it on every access. */
export type ElementTarget =
  | Element
  | (() => Element | null | undefined)
  | { readonly current?: Element | null | undefined }
  | { readonly value?: Element | null | undefined }
  | null
  | undefined;

/** Slot-index readers and noun-first part/slot builders never surface as commands. */
export type CommandsOf<Api extends object> = {
  readonly [
    K in keyof Api as K extends `get${string}Indexes`
      ? never
      : K extends Capitalize<K & string>
        ? never
        : Api[K] extends (...args: infer _Args) => unknown
          ? K
          : never
  ]: Api[K];
};

/** The readable members of an api, as reactive thunks. */
export type StateOf<Api extends object> = {
  readonly [
    K in keyof Api as Api[K] extends (...args: infer _Args) => unknown ? never : K
  ]: () => Api[K];
};

export type ControllerDefinition =
  | DefinedComponent<any, any, any>
  | (ControllerDef<any> & (() => unknown));

type CommandNames<D> = D extends { readonly commands?: readonly (infer K extends string)[] }
  ? K
  : D extends { readonly manifest: { readonly commands: readonly (infer K extends string)[] } }
    ? K
    : never;

type ReaderNames<D> = D extends { readonly readers?: readonly (infer K extends string)[] }
  ? K
  : D extends { readonly manifest: { readonly readers: readonly (infer K extends string)[] } }
    ? K
    : never;

type ControllerHandle<D, Api extends object> = SpinControllerHandle<
  Pick<CommandsOf<Api>, Extract<keyof CommandsOf<Api>, CommandNames<D>>>,
  Pick<StateOf<Api>, Extract<keyof StateOf<Api>, ReaderNames<D>>>
>;

export type ControllerFor<D> =
  D extends DefinedComponent<infer Api extends object, infer _A, infer _Events>
    ? ControllerHandle<D, Api>
    : D extends ControllerDef<infer Api extends object>
      ? ControllerHandle<D, Api>
      : never;

/** What a host holds when it holds a spin component. */
export interface SpinControllerHandle<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
> {
  /** Imperative calls the component declares. */
  readonly commands: TCommands;
  /** Reactive reads of the component's observable state. */
  readonly state: TState;
  /** The element setter for JSX `ref={binding.ref}`; feeds resolution. */
  readonly ref: (el: Element | null | undefined) => void;
  /** Re-run `listener` on any state move; returns a disposer. */
  subscribe(listener: () => void): () => void;
}

function resolveTarget(target: ElementTarget): Element | undefined {
  if (target === null || target === undefined) return undefined;
  if (typeof target === "function") return target() ?? undefined;
  if (typeof target !== "object") return undefined;
  if ("nodeType" in target && target.nodeType === 1) return target as Element;
  if ("current" in target) return target.current ?? undefined;
  if ("value" in target) return target.value ?? undefined;
  return target as Element;
}

function isControllerDefinition(value: unknown): value is ControllerDefinition {
  if (typeof value !== "function") return false;
  const definition = value as unknown as Record<string, unknown>;
  return "createBridge" in definition || "attach" in definition;
}

/** The handle for `target` — never nullish; resolution happens at call time. */
export function spinController<D extends ControllerDefinition>(def: D): ControllerFor<D>;
export function spinController<D extends ControllerDefinition>(
  target: ElementTarget,
  def: D,
): ControllerFor<D>;
export function spinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(target: ElementTarget, handle?: object): SpinControllerHandle<TCommands, TState>;
export function spinController(
  target: ElementTarget | ControllerDefinition,
  handleOrDef?: object,
): SpinControllerHandle<object, Record<string, () => unknown>> {
  const targetIsDefinition = isControllerDefinition(target);
  const targetArg: ElementTarget = targetIsDefinition ? undefined : (target as ElementTarget);
  const node = signal<Element | undefined>(resolveTarget(targetArg));
  const handle = targetIsDefinition ? target : handleOrDef;
  const resolveController = (): SpinController | undefined => {
    const el = node() ?? resolveTarget(targetArg);
    return el === undefined ? undefined : controllerOf(el, handle);
  };
  const commands = new Proxy({} as Record<string, unknown>, {
    get: (_t, key: string) => {
      const found = resolveController()?.commands[key];
      if (typeof found === "function") return found;
      return (..._args: readonly unknown[]): void => {};
    },
    has: (_t, key: string) => key in (resolveController()?.commands ?? {}),
    ownKeys: () => Reflect.ownKeys(resolveController()?.commands ?? {}),
    getOwnPropertyDescriptor: (_t, key: string) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(resolveController()?.commands ?? {}, key);
      if (descriptor === undefined) {
        return { configurable: true, enumerable: true };
      }
      return { ...descriptor, configurable: true };
    },
  });
  const state = new Proxy({} as Record<string, () => unknown>, {
    get: (_t, key: string) => {
      const found = resolveController()?.state[key];
      if (typeof found === "function") return found;
      return () => undefined;
    },
    has: (_t, key: string) => key in (resolveController()?.state ?? {}),
    ownKeys: () => Reflect.ownKeys(resolveController()?.state ?? {}),
    getOwnPropertyDescriptor: (_t, key: string) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(resolveController()?.state ?? {}, key);
      if (descriptor === undefined) {
        return { configurable: true, enumerable: true };
      }
      return { ...descriptor, configurable: true };
    },
  });
  return {
    commands: commands as object as never,
    state: state as Record<string, () => unknown> as never,
    ref: (el: Element | null | undefined): void => {
      node(el ?? undefined);
    },
    subscribe(listener: () => void): () => void {
      const owner = scope();
      let first = true;
      owner.run(() =>
        effect(() => {
          for (const read of Object.values(resolveController()?.state ?? {})) {
            read();
          }
          if (first) {
            first = false;
            return;
          }
          listener();
        }),
      );
      return () => owner.dispose();
    },
  };
}
