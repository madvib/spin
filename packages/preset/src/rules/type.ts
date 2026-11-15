import type { SpinRule } from "../utils/lookup.ts";
import { named, type ThemeContext } from "../utils/lookup.ts";

/**
 * Named type styles, spent as utilities.
 *
 * A style is a complete tuple the theme declares under `font.style.<name>` —
 * the face, the size, the weight, the tracking, the leading — and `type-<name>`
 * spends the whole tuple at once. The utility is the `type` root plus the
 * name the theme declared, so a style added to the theme is spendable by the
 * same change that added it.
 *
 * One rule for the one root `type`, matching only it: a blanket pattern would
 * swallow `text-lg`, `tracking-wide` and every other utility, so the rule
 * matches `^type-(.+)$` and nothing wider. An undeclared name resolves to
 * nothing and the rule abstains, which is what makes an unknown style an
 * unknown class rather than a silent empty declaration.
 */
export function namedTypeRules(): SpinRule[] {
  return [
    [
      /^type-(.+)$/,
      ([, name]: string[], ctx?: ThemeContext) => {
        // Dynamic: style name comes from the type-<name> class suffix.
        const family = named(ctx, "font-style", `${name}-family`);
        const size = named(ctx, "font-style", `${name}-size`);
        const weight = named(ctx, "font-style", `${name}-weight`);
        const tracking = named(ctx, "font-style", `${name}-tracking`);
        const leading = named(ctx, "font-style", `${name}-leading`);
        if (
          family === undefined &&
          size === undefined &&
          weight === undefined &&
          tracking === undefined &&
          leading === undefined
        ) {
          return undefined;
        }
        return {
          ...(family !== undefined ? { "font-family": family } : {}),
          ...(size !== undefined ? { "font-size": size } : {}),
          ...(weight !== undefined ? { "font-weight": weight } : {}),
          ...(tracking !== undefined ? { "letter-spacing": tracking } : {}),
          ...(leading !== undefined ? { "line-height": leading } : {}),
        };
      },
      { autocomplete: "type-$fontStyle" },
    ],
  ];
}

const ELEMENT_TYPE_FALLBACK: Readonly<Record<string, string>> = {
  h1: "display",
  h2: "title",
  h3: "heading",
  h4: "label",
  h5: "overline",
  h6: "overline",
  p: "body",
  li: "body",
  blockquote: "quote",
  code: "code",
  small: "caption",
  figcaption: "caption-emphasized",
  caption: "caption",
  th: "caption-emphasized",
  label: "label",
  legend: "label",
  dt: "body-emphasized",
};

function readTypeTuple(
  ctx: ThemeContext | undefined,
  prefix: string,
): Record<string, string> | undefined {
  const family = named(ctx, prefix, "family");
  const size = named(ctx, prefix, "size");
  const weight = named(ctx, prefix, "weight");
  const tracking = named(ctx, prefix, "tracking");
  const leading = named(ctx, prefix, "leading");
  if (
    family === undefined &&
    size === undefined &&
    weight === undefined &&
    tracking === undefined &&
    leading === undefined
  ) {
    return undefined;
  }
  return {
    ...(family !== undefined ? { "font-family": family } : {}),
    ...(size !== undefined ? { "font-size": size } : {}),
    ...(weight !== undefined ? { "font-weight": weight } : {}),
    ...(tracking !== undefined ? { "letter-spacing": tracking } : {}),
    ...(leading !== undefined ? { "line-height": leading } : {}),
  };
}

/** Internal `@apply` helpers for primitive sheets; not registered in `catalog.ts` or `spinRules`. */
export function elementTypeRules(): SpinRule[] {
  return [
    [
      /^type-element-([a-z0-9-]+)$/,
      ([, tag]: string[], ctx?: ThemeContext) => {
        const primary = readTypeTuple(ctx, `element-${tag}-type`);
        const fallbackName = ELEMENT_TYPE_FALLBACK[tag!];
        const shared = fallbackName !== undefined
          ? readTypeTuple(ctx, `font-style-${fallbackName}`)
          : undefined;
        return primary ?? shared;
      },
    ],
    [
      /^type-weight-([a-z0-9-]+)$/,
      ([, style]: string[], ctx?: ThemeContext) => {
        const weight = named(ctx, `font-style-${style}`, "weight");
        return weight === undefined ? undefined : { "font-weight": weight };
      },
    ],
    [
      /^type-face-([a-z0-9-]+)$/,
      ([, style]: string[], ctx?: ThemeContext) => {
        const family = named(ctx, `font-style-${style}`, "family");
        return family === undefined ? undefined : { "font-family": family };
      },
    ],
  ];
}
