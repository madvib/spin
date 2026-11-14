import type { DefinedComponent } from "@spinjs/components/runtime";
import {
  type ControllerFor,
  type ElementTarget,
  type SpinControllerHandle,
  spinController as coreSpinController,
} from "../controller.ts";

/**
 * Svelte adapter: `spinController(handle)` is the app controller's
 * instrument.
 *
 * Zero Svelte runtime dependency: returns both the `use:action` contract
 * (`action(node)`) and the `Readable` store contract (`subscribe`),
 * so a host uses whichever shape fits — `use:ctl.action` for the element, or
 * `$ctl` for the controller.
 *
 * The handle is never nullish: it resolves the action node lazily, so
 * `$ctl.commands.show()` is safe to call and `subscribe` replays the same
 * live handle.
 *
 * ```svelte
 * <script lang="ts">
 *   import { spinController } from "@spinjs/components/svelte";
 *   const drawer = spinController();
 * </script>
 * <spin-drawer use:drawer.action />
 * <button onclick={() => $drawer.commands.show()}>Show</button>
 * ```
 */

export interface SvelteSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
> {
  readonly action: (
    node: Element,
  ) => { destroy(): void };
  readonly ctl: SpinControllerHandle<TCommands, TState>;
  subscribe(
    run: (ctl: SpinControllerHandle<TCommands, TState>) => void,
  ): () => void;
}

export function spinController<D extends DefinedComponent<any, any, any>>(
  def: D,
): { readonly action: SvelteSpinController["action"]; readonly ctl: ControllerFor<D>; subscribe(run: (ctl: ControllerFor<D>) => void): () => void };
export function spinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(
  handle?: object,
): SvelteSpinController<TCommands, TState>;
export function spinController(
  targetOrHandle?: ElementTarget | DefinedComponent<any, any, any>,
  handleOrDef?: object,
): unknown {
  const isDef = (value: unknown): boolean =>
    typeof value === "function" &&
    "createBridge" in (value as unknown as Record<string, unknown>);
  const target: ElementTarget = isDef(targetOrHandle)
    ? undefined
    : (targetOrHandle as ElementTarget);
  const defOrHandle = isDef(targetOrHandle)
    ? targetOrHandle
    : handleOrDef;
  const ctl = coreSpinController(
    target as ElementTarget,
    defOrHandle as object,
  ) as SpinControllerHandle<object, Record<string, () => unknown>>;
  const subscribers = new Set<(ctl: unknown) => void>();
  const notify = (): void => {
    for (const run of subscribers) run(ctl);
  };
  return {
    action(actionNode: Element) {
      ctl.ref(actionNode);
      notify();
      return {
        destroy(): void {
          ctl.ref(undefined);
          notify();
        },
      };
    },
    get ctl(): unknown {
      return ctl;
    },
    subscribe(run: (ctl: unknown) => void): () => void {
      subscribers.add(run);
      run(ctl);
      return () => {
        subscribers.delete(run);
      };
    },
  };
}
