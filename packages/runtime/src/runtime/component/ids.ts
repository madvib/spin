/** Namespaced element ids: `<name>:<element-id>:<part>[:<slot>]`.
 *
 * One factory per connect replaces the hand-written id template strings.
 * Ids are stable per element instance; slot ids take the slot index. */

export type IdFn = (part: string, slot?: unknown) => string;

function partById(id: string, root?: () => Element) {
  const tree = root?.().getRootNode();
  const owner = tree && "getElementById" in tree ? tree as Document | ShadowRoot : document;
  return owner.getElementById(id);
}

/** Focus a part by id: a missing node is a no-op, never a throw (the
 * element may not be in the document). */
export function focuser(id: IdFn, root?: () => Element): (part: string, slot?: unknown) => void {
  return (part, slot) => {
    if (typeof document === "undefined") return;
    partById(id(part, slot), root)?.focus({ preventScroll: true });
  };
}

/** Measure a part by id: a missing node reports null, never a throw (the
 * element may not be in the document yet). Framework-core owned, so defs and
 * bags read geometry through this instead of touching `document` directly;
 * the node resolves through the same identity path `focuser` uses. */
export function measurer(
  id: IdFn,
  root?: () => Element,
): (part: string, slot?: unknown) => DOMRect | null {
  return (part, slot) => {
    if (typeof document === "undefined") return null;
    const node = partById(id(part, slot), root);
    if (!node) return null;
    try {
      return node.getBoundingClientRect();
    } catch {
      return null;
    }
  };
}

export function ids(name: string, id: string): IdFn {
  // An already-namespaced id is used verbatim: sub-scopes hand down their
  // own prefix, and a second namespace would orphan every part lookup.
  const root = id.startsWith(`${name}:`) ? id : `${name}:${id}`;
  return (part, slot) => {
    // An empty segment is the bare owner id (the root part carries no
    // suffix, so owner-scoped lookups never collide with a part name).
    if (part === "") return root;
    return slot === undefined || slot === null
      ? `${root}:${part}`
      : `${root}:${part}:${String(slot)}`;
  };
}
