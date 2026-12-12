import { createSignal } from "solid-js";
import { effect } from "@spinjs/components/runtime";
import type { ControllerFor, SpinControllerSnapshot } from "../controller.ts";
import type { DefinedComponent } from "@spinjs/components/runtime";

/**
 * Solid consumer for a machine's programmatic control. The ref callback
 * wires the element's controller handoff; an internal effect tracks the
 * machine's declared readers and republishes a frozen snapshot through a
 * signal. Commands are stable and throw before the handle is live or
 * after it is disposed. The hook never creates or owns the machine.
 *
 * ```tsx
 * const selection = useSpinController(select);
 * return <acme-select ref={selection.ref} />;
 * selection.commands.setOpen(true);
 * const open = selection.controller()?.state.open;
 * ```
 */
export function useSpinController<D extends DefinedComponent<any, any, any, any, any, any>>(
  def: D,
  binding = "s",
): {
  readonly ref: (el: Element) => void;
  readonly controller: () => SpinControllerSnapshot<D> | undefined;
  readonly commands: ControllerFor<D>["commands"];
} {
  type AnyController = {
    state: Record<string, () => unknown>;
    commands: Record<string, (...args: never[]) => unknown>;
  };
  const [snapshot, setSnapshot] = createSignal<SpinControllerSnapshot<D> | undefined>();
  let inner: AnyController | undefined;
  let phase: "idle" | "live" | "disposed" = "idle";
  let stop: (() => void) | undefined;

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

  const ref = (el: Element): void => {
    phase = "idle";
    const target = el as Element & {
      receiveControllers?: (value: Readonly<Record<string, unknown>> | undefined) => void;
    };
    target.receiveControllers = (value) => {
      inner = value?.[binding] as AnyController | undefined;
      stopTracking();
      if (inner === undefined) {
        phase = "disposed";
        setSnapshot(undefined);
        return;
      }
      phase = "live";
      stop = effect(() => {
        const state: Record<string, unknown> = {};
        for (const [key, read] of Object.entries(inner!.state)) {
          state[key] = read();
        }
        setSnapshot(() => state as unknown as SpinControllerSnapshot<D>);
      });
    };
  };

  return {
    ref,
    controller: snapshot,
    commands: Object.freeze(commands) as unknown as ControllerFor<D>["commands"],
  };
}
