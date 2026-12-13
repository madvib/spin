/** Reveals the active descendant on move; scrolls lists home when the active id goes away. */

export interface ScrollIntoViewParam {
  /** The id of the element to reveal; empty when nothing is active. */
  readonly activeId: () => string;
  /** The host's own reveal, replacing the built-in scrollIntoView. */
  readonly reveal?: () => void;
  /** Reveal the item flush with the container's edge instead of nearest. */
  readonly edge?: "start" | "end";
}

export interface ScrollIntoViewResult {
  update?(param: ScrollIntoViewParam | undefined): void;
  destroy?(): void;
}

export type ScrollIntoViewAction = (
  node: Element,
  param: ScrollIntoViewParam | undefined,
) => ScrollIntoViewResult | void;

export const scrollIntoView: ScrollIntoViewAction = (_node, param) => {
  let last: string | undefined;

  const reveal = (next: ScrollIntoViewParam | undefined): void => {
    const id = next?.activeId() ?? "";
    if (id.length === 0) {
      // Nothing is active: the panel closed (or the highlight cleared), which
      // is the moment the lists go home.
      if (last !== undefined) {
        for (const list of _node.querySelectorAll('[role="group"]')) {
          list.scrollTop = 0;
        }
        last = undefined;
      }
      return;
    }
    if (id === last) return;
    last = id;
    if (next?.reveal !== undefined) {
      next.reveal();
      return;
    }
    const target = document.getElementById(id);
    if (!(target instanceof HTMLElement)) return;
    target.scrollIntoView({ block: next?.edge ?? "nearest", inline: "nearest" });
  };

  reveal(param);

  return {
    update: (next) => reveal(next),
    destroy: () => {
      last = undefined;
    },
  };
};
