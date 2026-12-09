import type { Facts, Finding, LiteralFacts } from "./core.ts";

/**
 * A token referenced by hand.
 *
 * A custom property is generated output, never an interface. When a
 * component spends a token it reads the theme the generator already
 * injected, so a renamed token cannot leave it pointing at nothing and a
 * literal string cannot sit in the source where nothing checks it.
 */
export function checkNoHandwrittenTokens(
  facts: Facts,
  node: LiteralFacts,
): Finding[] {
  if (!facts.readable) return [];
  const out: Finding[] = [];
  for (const match of node.text.matchAll(/var\(\s*--([a-z0-9-]+)\s*\)/g)) {
    const token = match[1] as string;
    out.push({
      messageId: "handwritten",
      data: {
        token,
        group: token.split("-")[0] ?? "",
        step: token,
        // The token's path in the theme, which is what a reader asks for:
        // the variable is the generator's spelling of it, and the path is
        // the token's own name.
        path: facts.paths.get(`--${token}`) ?? token,
      },
      position: node.position,
      remedy: "Read the theme's token `" +
        (facts.paths.get(`--${token}`) ?? token) + "`.",
    });
  }
  return out;
}
