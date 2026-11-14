import type { DefinedComponent } from "@spinjs/components/runtime";
import {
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
 * The handle is never nullish: it resolves the element on every access, so the
 * host holds one handle. It stays callable for hosts that prefer `ctl()`
 * reads.
 *
 * State reads are the component's own signals, so reading
 * `ctl.state.<field>()` inside a tracking scope subscribes to that
 * component's moves — no polling, no synthetic events.
 *
 * ```tsx
 * const drawer = useSpinController(drawerEl, drawerDef);
 * <spin-drawer ref={drawer.ref} prop:open={open()} on:open-change={(e) => setOpen(e.detail.open)} />
 * drawer.commands.show();
 * ```
 */

export type SpinControllerAccessor<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
> = (() => SpinControllerHandle<TCommands, TState>) &
  SpinControllerHandle<TCommands, TState>;

export function useSpinController<D extends DefinedComponent<any, any, any>>(
  def: D,
): (() => ControllerFor<D>) & ControllerFor<D>;
export function useSpinController<D extends DefinedComponent<any, any, any>>(
  target: ElementTarget,
  def: D,
): (() => ControllerFor<D>) & ControllerFor<D>;
export function useSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(
  el: ElementTarget,
  handle?: object,
): SpinControllerAccessor<TCommands, TState>;
export function useSpinController(
  target: ElementTarget | DefinedComponent<any, any, any>,
  handleOrDef?: object,
): unknown {
  const ctl = spinController(
    target as ElementTarget,
    handleOrDef as object,
  ) as SpinControllerHandle<object, Record<string, () => unknown>>;
  const accessor = (() => ctl) as (() => typeof ctl) & typeof ctl;
  return Object.assign(accessor, ctl);
}
