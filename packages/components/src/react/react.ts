import { useCallback, useRef, useState } from "react";
import { effect } from "@spinjs/components/runtime";
import type { ControllerFor, SpinControllerSnapshot } from "../controller.ts";
import type { DefinedComponent } from "@spinjs/components/runtime";

/**
 * React consumer for a machine's programmatic control. The ref callback
 * wires the element's controller handoff; an internal effect tracks the
 * machine's declared readers and republishes a frozen snapshot whenever
 * they move. Commands are stable and throw before the handle is live or
 * after it is disposed. The hook never creates or owns the machine.
 *
 * ```tsx
 * const selection = useSpinController(select);
 * return <acme-select ref={selection.ref} />;
 * selection.commands.setOpen(true);
 * const open = selection.state?.open;
 * ```
 */
export function useSpinController<D extends DefinedComponent<any, any, any, any, any, any>>(
  def: D,
  binding = "s",
): {
  readonly ref: (el: Element | null) => void;
  readonly state: SpinControllerSnapshot<D> | undefined;
  readonly commands: ControllerFor<D>["commands"];
} {
  type AnyController = {
    state: Record<string, () => unknown>;
    commands: Record<string, (...args: never[]) => unknown>;
  };
  const innerRef = useRef<{ current: AnyController | undefined }>({ current: undefined });
  const phaseRef = useRef<"idle" | "live" | "disposed">("idle");
  const stopRef = useRef<(() => void) | undefined>(undefined);
  const [snapshot, setSnapshot] = useState<SpinControllerSnapshot<D> | undefined>(undefined);
  const commandsRef = useRef<ControllerFor<D>["commands"] | undefined>(undefined);

  if (commandsRef.current === undefined) {
    const view = new Set<string>(def.viewCommands ?? []);
    const commands: Record<string, (...args: unknown[]) => unknown> = {};
    for (const name of def.manifest.commands) {
      if (view.has(name)) continue;
      commands[name] = (...args: unknown[]) => {
        const inner = innerRef.current.current;
        if (inner === undefined) {
          throw new Error(
            phaseRef.current === "disposed"
              ? "[spin] machine instance disposed"
              : "[spin] controller not connected",
          );
        }
        const fn = inner.commands[name] as unknown as (...a: unknown[]) => unknown;
        return fn(...args);
      };
    }
    commandsRef.current = Object.freeze(commands) as unknown as ControllerFor<D>["commands"];
  }

  const stopTracking = (): void => {
    stopRef.current?.();
    stopRef.current = undefined;
  };

  const ref = useCallback((el: Element | null): void => {
    stopTracking();
    if (el === null) {
      innerRef.current.current = undefined;
      if (phaseRef.current === "live") phaseRef.current = "disposed";
      setSnapshot(undefined);
      return;
    }
    phaseRef.current = "idle";
    const target = el as Element & {
      receiveControllers?: (value: Readonly<Record<string, unknown>> | undefined) => void;
    };
    target.receiveControllers = (value) => {
      const next = value?.[binding] as AnyController | undefined;
      innerRef.current.current = next;
      stopTracking();
      if (next === undefined) {
        phaseRef.current = "disposed";
        setSnapshot(undefined);
        return;
      }
      phaseRef.current = "live";
      stopRef.current = effect(() => {
        const state: Record<string, unknown> = {};
        for (const [key, read] of Object.entries(next.state)) {
          state[key] = read();
        }
        setSnapshot(state as unknown as SpinControllerSnapshot<D>);
      });
    };
  }, [binding]);

  return { ref, state: snapshot, commands: commandsRef.current };
}
