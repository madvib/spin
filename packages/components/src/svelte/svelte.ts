import { writable, type Readable } from "svelte/store";
import { effect } from "@spinjs/components/runtime";
import type { ControllerFor, SpinControllerSnapshot } from "../controller.ts";
import type { DefinedComponent } from "@spinjs/components/runtime";

/**
 * Svelte consumer for a machine's programmatic control. The action wires
 * the element's controller handoff (Svelte templates cannot set JS
 * properties declaratively); an internal effect tracks the machine's
 * declared readers and republishes a frozen snapshot through the store.
 * Commands are stable and throw before the handle is live or after it is
 * disposed. The adapter never creates or owns the machine.
 *
 * ```svelte
 * <script lang="ts">
 *   const selection = spinController(select);
 * </script>
 * <acme-select use:selection.action />
 * <button onclick={() => selection.commands.setOpen(true)}>Open</button>
 * <p>{$selection.state?.open}</p>
 * ```
 */
export function spinController<D extends DefinedComponent<any, any, any, any, any, any>>(
  def: D,
  binding = "s",
): {
  readonly action: (node: Element) => { destroy(): void };
  readonly subscribe: Readable<SpinControllerSnapshot<D> | undefined>["subscribe"];
  readonly commands: ControllerFor<D>["commands"];
} {
  type AnyController = {
    state: Record<string, () => unknown>;
    commands: Record<string, (...args: never[]) => unknown>;
  };
  let inner: AnyController | undefined;
  let phase: "idle" | "live" | "disposed" = "idle";
  let stop: (() => void) | undefined;
  const store = writable<SpinControllerSnapshot<D> | undefined>(undefined);

  const stopTracking = (): void => {
    stop?.();
    stop = undefined;
  };

  const view = new Set<string>(def.viewCommands ?? []);
  const commands: Record<string, (...args: unknown[]) => unknown> = {};
  for (const name of def.manifest.commands) {
    if (view.has(name)) continue;
    commands[name] = (...args: unknown[]) => {
      if (inner === undefined) {
        throw new Error(
          phase === "disposed"
            ? "[spin] machine instance disposed"
            : "[spin] controller not connected",
        );
      }
      const fn = inner.commands[name] as unknown as (...a: unknown[]) => unknown;
      return fn(...args);
    };
  }

  const action = (node: Element): { destroy(): void } => {
    phase = "idle";
    const target = node as Element & {
      receiveControllers?: (value: Readonly<Record<string, unknown>> | undefined) => void;
    };
    target.receiveControllers = (value) => {
      inner = value?.[binding] as AnyController | undefined;
      stopTracking();
      if (inner === undefined) {
        phase = "disposed";
        store.set(undefined);
        return;
      }
      phase = "live";
      stop = effect(() => {
        const state: Record<string, unknown> = {};
        for (const [key, read] of Object.entries(inner!.state)) {
          state[key] = read();
        }
        store.set(state as unknown as SpinControllerSnapshot<D>);
      });
    };
    return {
      destroy(): void {
        stopTracking();
        inner = undefined;
        if (phase === "live") phase = "disposed";
        store.set(undefined);
      },
    };
  };

  return {
    action,
    subscribe: store.subscribe,
    commands: Object.freeze(commands) as unknown as ControllerFor<D>["commands"],
  };
}
