import type { Facts, Finding, LiteralFacts } from "./core.ts";

/**
 * Invariant: a hand-written `var(--token)` in component source is never a
 * valid interface — the token must be read through the theme so a rename
 * cannot leave it dangling.
 */
export function checkNoHandwrittenTokens(
  facts: Facts,
  node: LiteralFacts,
): Finding[] {
  if (!facts?.readable || typeof node?.text !== "string") return [];
  const out: Finding[] = [];
  for (const match of node.text.matchAll(/var\(\s*--([a-z0-9-]+)\s*\)/g)) {
    const token = match[1] as string;
    const path = facts.paths?.get(`--${token}`) ?? token;
    out.push({
      messageId: "handwritten",
      data: {
        token,
        group: token.split("-")[0] ?? "",
        step: token,
        path,
      },
      position: node.position,
      remedy: "Read the theme's token `" + path + "`.",
    });
  }
  return out;
}
