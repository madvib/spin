import {
  type ControllerDefinition,
  type ControllerFor,
  type ElementTarget,
  type SpinControllerHandle,
  spinController,
} from "../controller.ts";

export { spinController };

/**
 * Solid adapter: `useSpinController(el)` is the app controller's
 * instrument.
 *
 * The element is a locator, not a product — the host already owns it. What
 * this adds is the component's controller surface (`{ commands, state }`),
 * reached through the same context markup consumes. Whether a
 * machine or the platform owns the component's state is invisible here: the
 * surface is the same.
 *
 * The binding is never nullish: it resolves the element on every access, so the
 * host holds one binding.
 *
 * State reads are the component's own signals, so reading
 * `binding.state.<field>()` inside a tracking scope subscribes to that
 * component's moves — no polling, no synthetic events.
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
  return spinController(target as ElementTarget, handleOrDef as object);
}
