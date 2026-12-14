import { own } from "../core/signal.ts";

export {
  createAction,
  runAction,
  type ActionResult,
  type ElementAction,
} from "../actions/action.ts";

export type SlotLookup = (name: string) => Node[];

export function on<E extends Event = Event>(
  el: EventTarget,
  event: string,
  handler: (e: E) => void,
): () => void {
  const wrapped = (e: Event): void => {
    handler(e as E);
  };
  el.addEventListener(event, wrapped);
  const stop = () => el.removeEventListener(event, wrapped);
  try {
    own(stop);
  } catch {
    // No scope is active. The caller owns the disposer.
  }
  return stop;
}
