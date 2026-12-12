import { computed, onUnmounted, ref, shallowRef, watch, type ComputedRef, type Ref } from "vue";
import { effect } from "@spinjs/components/runtime";
import type { ControllerFor, SpinControllerSnapshot } from "../controller.ts";
import type { DefinedComponent } from "@spinjs/components/runtime";

/**
 * Vue consumer for a machine's programmatic control. The ref callback
 * wires the element's controller handoff; an internal effect tracks the
 * machine's declared readers and republishes a frozen snapshot through a
 * computed. Commands are stable and throw before the handle is live or
 * after it is disposed. The composable never creates or owns the machine.
 *
 * ```vue
 * <script setup>
 * const selection = useSpinController(select);
 * </script>
 * <template>
 *   <acme-select :ref="selection.ref" />
 * </template>
 * ```
 */
export function useSpinController<D extends DefinedComponent<any, any, any, any, any, any>>(
  def: D,
  binding = "s",
): {
  readonly ref: (el: Element | null) => void;
  readonly state: ComputedRef<SpinControllerSnapshot<D> | undefined>;
  readonly commands: ControllerFor<D>["commands"];
} {
  type AnyController = {
    state: Record<string, () => unknown>;
    commands: Record<string, (...args: never[]) => unknown>;
  };
  const inner = shallowRef<AnyController | undefined>(undefined);
  const phase = ref<"idle" | "live" | "disposed">("idle");
  const version = ref(0);
  const snapshot: Ref<SpinControllerSnapshot<D> | undefined> = ref(undefined);
  let stop: (() => void) | undefined;

  const stopTracking = (): void => {
    stop?.();
    stop = undefined;
  };

  watch(inner, (next) => {
    stopTracking();
    if (next === undefined) {
      snapshot.value = undefined;
      return;
    }
    phase.value = "live";
    stop = effect(() => {
      const state: Record<string, unknown> = {};
      for (const [key, read] of Object.entries(next.state)) {
        state[key] = read();
      }
      snapshot.value = state as unknown as SpinControllerSnapshot<D>;
      version.value++;
    });
  });

  onUnmounted(stopTracking);

  const view = new Set<string>(def.viewCommands ?? []);
  const commands: Record<string, (...args: unknown[]) => unknown> = {};
  for (const name of def.manifest.commands) {
    if (view.has(name)) continue;
    commands[name] = (...args: unknown[]) => {
      const current = inner.value;
      if (current === undefined) {
        throw new Error(
          phase.value === "disposed"
            ? "[spin] machine instance disposed"
            : "[spin] controller not connected",
        );
      }
      const fn = current.commands[name] as unknown as (...a: unknown[]) => unknown;
      return fn(...args);
    };
  }

  const refCallback = (el: Element | null): void => {
    if (el === null) {
      inner.value = undefined;
      if (phase.value === "live") phase.value = "disposed";
      return;
    }
    phase.value = "idle";
    const target = el as Element & {
      receiveControllers?: (value: Readonly<Record<string, unknown>> | undefined) => void;
    };
    target.receiveControllers = (value) => {
      const next = value?.[binding] as AnyController | undefined;
      inner.value = next;
      if (next === undefined) phase.value = "disposed";
    };
  };

  const state = computed(() => {
    void version.value;
    return snapshot.value;
  });

  return {
    ref: refCallback,
    state,
    commands: Object.freeze(commands) as unknown as ControllerFor<D>["commands"],
  };
}
