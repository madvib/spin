import type { DefinedComponent } from "@spinjs/components/runtime";
import {
  type ControllerFor,
  type ElementTarget,
  type SpinControllerHandle,
  spinController,
} from "../controller.ts";

/**
 * Vue adapter: `useSpinController(elRef)` is the app controller's instrument.
 *
 * Zero Vue runtime dependency: the host passes a Vue `Ref<Element | null>`
 * or a getter, and the composable holds one handle that resolves on every
 * access — the same lazy resolution the Solid adapter documents.
 *
 * ```vue
 * <script setup lang="ts">
 * import { ref } from "vue";
 * import { useSpinController } from "@spinjs/components/vue";
 * const drawerEl = ref<HTMLElement | null>(null);
 * const drawer = useSpinController(drawerEl);
 * </script>
 * ```
 */

export type ElementSource =
  | { readonly value?: Element | null | undefined }
  | (() => Element | null | undefined);

export interface VueSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
> {
  readonly current: SpinControllerHandle<TCommands, TState>;
}

export function useSpinController<D extends DefinedComponent<any, any, any>>(
  def: D,
): { readonly current: ControllerFor<D> };
export function useSpinController<D extends DefinedComponent<any, any, any>>(
  target: ElementTarget,
  def: D,
): { readonly current: ControllerFor<D> };
export function useSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(
  elRef: ElementTarget,
  handle?: object,
): VueSpinController<TCommands, TState>;
export function useSpinController(
  target: ElementTarget | DefinedComponent<any, any, any>,
  handleOrDef?: object,
): unknown {
  const ctl = spinController(
    target as ElementTarget,
    handleOrDef as object,
  ) as SpinControllerHandle<object, Record<string, () => unknown>>;
  return {
    get current(): unknown {
      return ctl;
    },
  };
}
