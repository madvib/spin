/** `dispose` reaches every effect created under `run`: a binding must not outlive its element. */

import {
  computed,
  effect,
  effectScope,
  endBatch,
  setActiveSub,
  signal,
  startBatch,
  trigger,
} from "alien-signals";

export { computed, effect, signal, trigger };

/** A readable-and-writable value. */
export type Signal<T> = {
  (): T;
  (value: T): void;
};

/** Run `fn` with writes deferred, then flush once. */
export function batch<T>(fn: () => T): T {
  startBatch();
  try {
    return fn();
  } finally {
    endBatch();
  }
}

/** Read without subscribing. */
export function untrack<T>(fn: () => T): T {
  const prevSub = setActiveSub(undefined);
  try {
    return fn();
  } finally {
    setActiveSub(prevSub);
  }
}

/** A unit of ownership: work created under `run` dies with `dispose`. */
export interface OwnerScope {
  /** Runs `fn` with this scope active, so what it creates is owned here. */
  run<T>(fn: () => T): T;
  /** Registers teardown to run at `dispose`. */
  own(dispose: () => void): void;
  /** Tears down everything created under `run`, plus everything `own`ed. */
  dispose(): void;
  /** The scope this one was created within, if any. */
  readonly parent: OwnerScope | undefined;
}

/** The scope whose `run` is currently executing, if any. */
let activeScope: OwnerScope | undefined;

/**
 * The object form of alien-signals' `effectScope`. Teardown runs
 * newest-first, effects before `own`ed teardown.
 */
export function scope(parent: OwnerScope | undefined = activeScope): OwnerScope {
  const groups: Array<() => void> = [];
  const teardowns: Array<() => void> = [];
  let disposed = false;

  const self: OwnerScope = {
    parent,
    run<T>(fn: () => T): T {
      if (disposed) {
        throw new Error("scope.run: the scope is disposed");
      }
      const prevScope = activeScope;
      activeScope = self;
      try {
        let value!: T;
        // `effectScope` links effects made in `fn` to the group.
        groups.push(effectScope(() => {
          value = fn();
        }));
        return value;
      } finally {
        activeScope = prevScope;
      }
    },
    own(dispose: () => void) {
      // Registering against a dead scope still releases the resource, now.
      if (disposed) {
        dispose();
        return;
      }
      teardowns.push(dispose);
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      // Drain everything even if a teardown throws; rethrow the first.
      let failure: unknown;
      let failed = false;
      const drain = (fns: Array<() => void>): void => {
        for (let i = fns.length - 1; i >= 0; i--) {
          try {
            fns[i]?.();
          } catch (error) {
            if (!failed) {
              failed = true;
              failure = error;
            }
          }
        }
        fns.length = 0;
      };
      drain(groups);
      drain(teardowns);
      if (failed) {
        throw failure;
      }
    },
  };

  return self;
}

/**
 * Registers teardown with the scope currently running. Outside a scope
 * there is nothing to defer to, so this throws rather than dropping it.
 */
export function own(dispose: () => void): void {
  if (activeScope === undefined) {
    throw new Error("own: called outside of scope.run");
  }
  activeScope.own(dispose);
}
