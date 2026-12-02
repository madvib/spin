import {
  type ControllerDefinition,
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
 * so a host uses whichever shape fits — `use:binding.action` for the element,
 * or `$binding` for commands and state.
 *
 * The binding is never nullish: it resolves the action node lazily, so
 * `$binding.commands.show()` is safe to call and `subscribe` emits that same
 * direct binding.
 *
 * ```svelte
 * <script lang="ts">
 *   import { spinController } from "@spinjs/components/svelte";
 *   import { select } from "@spinjs/components";
 *   const selection = spinController(select);
 * </script>
 * <acme-select-basic use:selection.action />
 * <button onclick={() => $selection.commands.setOpen(true)}>Open</button>
 * ```
 */

export interface SvelteSpinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
> {
  readonly action: (node: Element) => { destroy(): void };
  subscribe(run: (binding: SpinControllerHandle<TCommands, TState>) => void): () => void;
}

export function spinController<D extends ControllerDefinition>(
  def: D,
): {
  readonly action: SvelteSpinController["action"];
  subscribe(run: (binding: ControllerFor<D>) => void): () => void;
};
export function spinController<
  TCommands extends object = object,
  TState extends object = Record<string, () => unknown>,
>(handle?: object): SvelteSpinController<TCommands, TState>;
export function spinController(
  targetOrHandle?: ElementTarget | ControllerDefinition,
  handleOrDef?: object,
): unknown {
  const binding = coreSpinController(
    targetOrHandle as ElementTarget,
    handleOrDef as object,
  ) as SpinControllerHandle<object, Record<string, () => unknown>>;
  const subscribers = new Set<(value: unknown) => void>();
  const notify = (): void => {
    for (const run of subscribers) run(binding);
  };
  let stopState: (() => void) | undefined;
  let syncing = false;
  return {
    action(actionNode: Element) {
      syncing = true;
      try {
        binding.ref(actionNode);
      } finally {
        syncing = false;
      }
      notify();
      return {
        destroy(): void {
          syncing = true;
          try {
            binding.ref(undefined);
          } finally {
            syncing = false;
          }
          notify();
        },
      };
    },
    subscribe(run: (value: unknown) => void): () => void {
      subscribers.add(run);
      if (subscribers.size === 1) {
        stopState = binding.subscribe(() => {
          if (!syncing) notify();
        });
      }
      run(binding);
      return () => {
        subscribers.delete(run);
        if (subscribers.size === 0) {
          stopState?.();
          stopState = undefined;
        }
      };
    },
  };
}
