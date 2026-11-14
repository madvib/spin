import { controllerOf, type SpinController } from "@spinjs/components/runtime";
import { effect, scope, signal } from "@spinjs/components/runtime";
import type { DefinedComponent } from "@spinjs/components/runtime";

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

/** Prop-getter names never surface as commands. */
export type PropGetterName = `get${string}Props` | `get${string}Indexes`;

/** The callable members of an api, minus prop getters. */
export type CommandsOf<Api extends object> = {
  readonly [K in keyof Api as K extends PropGetterName ? never
    : Api[K] extends (...args: infer _Args) => unknown ? K : never]: Api[K];
};

/** The readable members of an api, as reactive thunks. */
export type StateOf<Api extends object> = {
  readonly [K in keyof Api as Api[K] extends (...args: infer _Args) => unknown ? never : K]: () => Api[K];
};

/** The inferred handle for a `DefinedComponent`. */
export type ControllerFor<D> = D extends DefinedComponent<infer Api extends object, infer _A, infer _Events>
  ? SpinControllerHandle<CommandsOf<Api>, StateOf<Api>>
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
  /** The element setter for JSX `ref={ctl.ref}`; feeds resolution. */
  readonly ref: (el: Element | null | undefined) => void;
  /** Re-run `listener` on any state move; returns a disposer. */
  subscribe(listener: () => void): () => void;
}

function resolveTarget(target: ElementTarget): Element | undefined {
  if (target === null || target === undefined) return undefined;
  if (typeof target === "function") return target() ?? undefined;
  if (typeof target !== "object") return undefined;
  if ("current" in target) return target.current ?? undefined;
  if ("value" in target) return target.value ?? undefined;
  return target as Element;
}

/** The handle for `target` — never nullish; resolution happens at call time. */
export function spinController<D extends DefinedComponent<any, any, any>>(
  def: D,
): ControllerFor<D>;
export function spinController<D extends DefinedComponent<any, any, any>>(
  target: ElementTarget,
  def: D,
): ControllerFor<D>;
export function spinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(
  target: ElementTarget,
  handle?: object,
): SpinControllerHandle<TCommands, TState>;
export function spinController(
  target: ElementTarget | DefinedComponent<any, any, any>,
  handleOrDef?: object,
): SpinControllerHandle<object, Record<string, () => unknown>> {
  const isDef = (value: unknown): value is DefinedComponent<any, any, any> =>
    typeof value === "function" &&
    "createBridge" in (value as unknown as Record<string, unknown>);
  const targetArg: ElementTarget = isDef(target)
    ? undefined
    : (target as ElementTarget);
  const node = signal<Element | undefined>(resolveTarget(targetArg));
  const handle = isDef(handleOrDef)
    ? (handleOrDef as unknown as object)
    : handleOrDef;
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
      const descriptor = Reflect.getOwnPropertyDescriptor(
        resolveController()?.commands ?? {},
        key,
      );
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
      const descriptor = Reflect.getOwnPropertyDescriptor(
        resolveController()?.state ?? {},
        key,
      );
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
        })
      );
      return () => owner.dispose();
    },
  };
}
