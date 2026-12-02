import type { RefObject } from "react";
import {
  type ControllerDefinition,
  type ControllerFor,
  type ElementTarget,
  type SpinControllerHandle,
  spinController,
} from "../controller.ts";

/**
 * React adapter: `useSpinController(el)` is the app controller's instrument.
 *
 * The element is a locator — a ref, or a RefObject whose `.current` the hook
 * reads. What this adds is the component's controller surface
 * (`{ commands, state }`), reached through the same context markup
 * consumes. A machine-owned and a platform-owned component present the same
 * surface; the host cannot tell which it holds.
 *
 * The handle is never nullish and synchronous: React has no tracking scope, so
 * `state` is read at render time — the reads are live, and the host
 * re-renders on the component's events, which it subscribes directly on the
 * element. Props are element props; this handle is only for imperative
 * commands and reactive state reads.
 *
 * ```tsx
 * const selection = useSpinController(select);
 * return <>
 *   <acme-select-basic ref={selection.ref} />
 *   <button type="button" onClick={() => selection.commands.setOpen(true)}>Open</button>
 * </>;
 * ```
 */

export function useSpinController<D extends ControllerDefinition>(def: D): ControllerFor<D>;
export function useSpinController<D extends ControllerDefinition>(
  target: ElementTarget,
  def: D,
): ControllerFor<D>;
export function useSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(el: ElementTarget, handle?: object): SpinControllerHandle<TCommands, TState>;
export function useSpinController(
  target: ElementTarget | ControllerDefinition,
  handleOrDef?: object,
): unknown {
  return spinController(target as unknown as RefObject<Element | null>, handleOrDef as object);
}
