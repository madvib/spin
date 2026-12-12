/**
 * The machine controller type: what an SFC hands a host for one machine
 * instance it explicitly exports. Type-only — the value travels on the
 * component element as a plain JS object; there is no runtime lookup.
 */
export type { ControllerFor } from "@spinjs/components/runtime";
import type { ControllerFor } from "@spinjs/components/runtime";

/** The frozen read values of a controller's state, as one snapshot object. */
export type ControllerSnapshot<C extends Record<string, () => unknown>> = {
  readonly [K in keyof C]: ReturnType<C[K]>;
};

/** The snapshot type for a defined component's handed-off controller. */
export type SpinControllerSnapshot<D> = ControllerSnapshot<ControllerFor<D>["state"]>;
