/** Physical keys mapped to intents; consumers own neighbor resolution and loop policy. */

/** The intent a key expresses in a roving selection. */
export type KeyIntent =
  | { readonly intent: "next" }
  | { readonly intent: "prev" }
  | { readonly intent: "first" }
  | { readonly intent: "last" };

/** A key → intent table; missing keys are simply not handled. */
export type KeyTable = Readonly<Record<string, KeyIntent | undefined>>;

export function listFocus(send: (event: { type: "LIST.FOCUS" } | { type: "LIST.BLUR" }) => void) {
  const within = (event: FocusEvent) =>
    event.relatedTarget instanceof Node &&
    event.currentTarget instanceof Element &&
    event.currentTarget.contains(event.relatedTarget);
  return {
    onFocusin(event: FocusEvent) {
      if (!within(event)) send({ type: "LIST.FOCUS" });
    },
    onFocusout(event: FocusEvent) {
      if (!within(event)) send({ type: "LIST.BLUR" });
    },
  };
}

/** Roving keys on both axes with implicit loop wrap (tabs' model). */
export const ROVING_KEYS: KeyTable = {
  ArrowRight: { intent: "next" },
  ArrowDown: { intent: "next" },
  ArrowLeft: { intent: "prev" },
  ArrowUp: { intent: "prev" },
  Home: { intent: "first" },
  End: { intent: "last" },
};
