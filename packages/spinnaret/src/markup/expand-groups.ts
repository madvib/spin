/** Expands `data-[open]:(bg-x text-y)` variant groups in static markup. */

const GROUP = /([^\s:"'()]+):\(([^()]*)\)/g;

/** Expand one level of `prefix:(a b)` groups in a class string. */
function expandOnce(classes: string): string {
  return classes.replace(GROUP, (_match, prefix: string, body: string) => {
    const items = body.split(/\s+/).filter((item) => item.length > 0);
    return items.map((item) => `${prefix}:${item}`).join(" ");
  });
}

/** Expand variant groups in static text until none remain (nesting). */
export function expandVariantGroups(source: string): string {
  let prev = source;
  for (let depth = 0; depth < 5; depth++) {
    const next = expandOnce(prev);
    if (next === prev) return next;
    prev = next;
  }
  return prev;
}
