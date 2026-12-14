/**
 * Class-name string helpers the surviving rules share.
 *
 * Prefix stripping and fix construction: pure string reads over the
 * class list, with no engine behind them.
 */

import type { ClassFacts, TextEdit } from "./core.ts";

/**
 * The class name a variant prefix leaves behind.
 *
 * `hover:bg-primary` is `bg-primary` under a state, and the tier of a
 * utility does not change with the state it is in. A prefix the vocabulary
 * does not know is left alone: `md:flex` is only a variant if `md:` is a
 * breakpoint the theme declares. wind4's attribute variants ride in the
 * preset (`data-[…]:`, `aria-[…]:`, `group-*:`/`peer-*:`): the bracket
 * carries the selector, so any `data-`/`aria-` head is a prefix by shape.
 */
const DATA_ARIA_HEAD = /^(data|aria)-/;
const GROUP_PEER_HEAD = /^(group|peer)(-.+)?$/;

export function coreName(
  cls: string,
  prefixes: ReadonlySet<string>,
): string {
  const parts = cls.split(":");
  if (parts.length === 1) return cls;
  for (const part of parts.slice(0, -1)) {
    if (DATA_ARIA_HEAD.test(part)) continue;
    if (GROUP_PEER_HEAD.test(part)) continue;
    if (!prefixes.has(`${part}:`)) return cls;
  }
  return parts[parts.length - 1] as string;
}


/**
 * The edit that writes a style where a removed utility stood.
 *
 * The replacement keeps the list tidy by construction: it covers the
 * class's own range only, so no space goes with it.
 */
export function replacementOf(
  node: ClassFacts,
  index: number,
  text: string,
): TextEdit | undefined {
  const token = node.tokens?.[index];
  if (token === undefined) return undefined;
  const [start, end] = token.range;
  return { range: [start, end], text };
}
