import {
  type ControllerDefinition,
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
 * import { select } from "@spinjs/components";
 * const el = ref<HTMLElement | null>(null);
 * const selection = useSpinController(el, select);
 * selection.commands.setOpen(true);
 * </script>
 * <acme-select-basic :ref="selection.ref" />
 * ```
 */

export type ElementSource =
  | { readonly value?: Element | null | undefined }
  | (() => Element | null | undefined);

export function useSpinController<D extends ControllerDefinition>(def: D): ControllerFor<D>;
export function useSpinController<D extends ControllerDefinition>(
  target: ElementTarget,
  def: D,
): ControllerFor<D>;
export function useSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(elRef: ElementTarget, handle?: object): SpinControllerHandle<TCommands, TState>;
export function useSpinController(
  target: ElementTarget | ControllerDefinition,
  handleOrDef?: object,
): unknown {
  return spinController(target as ElementTarget, handleOrDef as object);
}
