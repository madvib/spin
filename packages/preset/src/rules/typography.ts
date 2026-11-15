import type { SpinRule, ThemeContext } from "../utils/lookup.ts";
import { staticRules } from "../utils/factories.ts";
import { STATIC_DECLS } from "../utils/declarations.ts";
import { OUTLINE, TEXT_TRANSFORMS } from "../utils/vocabulary.ts";
export const TYPOGRAPHY_NAMES: readonly string[] = [
  ...Object.keys(TEXT_TRANSFORMS),
  ...Object.keys(OUTLINE),
  "outline-none",
  "outline-ring",
];


export function typographyRules(): SpinRule[] {
  return [
    // TYPE-c (styles own type): the `tracking-*`/`leading-*` dynamic rules
    // are gone — single-decision adjustments ride placement-open `type-*`
    // plus styles, never a parallel atom path. What remains is the
    // capitalisation and the focus ring: fixed steps a theme may override
    // through `extendTheme`, but never has to name by hand.
    ...staticRules(
      [...Object.keys(TEXT_TRANSFORMS), ...Object.keys(OUTLINE)],
      STATIC_DECLS,
    ),
    [
      /^outline-none$/,
      (_m, ctx?: ThemeContext) => {
        const width = ctx?.theme?.focus?.width;
        if (width === undefined) return;
        return { outline: `${width} solid transparent` };
      },
      { autocomplete: "outline-none" },
    ],
    // The theme's focus ring as one utility: its stroke, its standoff, and
    // the control's own edge taking the ring's ink.
    [
      /^outline-ring$/,
      (_m, ctx?: ThemeContext) => {
        const width = ctx?.theme?.focus?.width;
        const offset = ctx?.theme?.focus?.offset;
        const color = ctx?.theme?.color?.["focus-ring"];
        if (width === undefined && offset === undefined && color === undefined) {
          return undefined;
        }
        return {
          ...(width !== undefined && color !== undefined
            ? { outline: `${width} solid ${color}` }
            : {}),
          ...(offset !== undefined ? { "outline-offset": offset } : {}),
          ...(color !== undefined ? { "border-color": color } : {}),
        };
      },
      { autocomplete: "outline-ring" },
    ],
    // TYPE-b (remove raw type utilities): the `font-*` family/weight rule is
    // gone — families and weights arrive only inside named `type-*` styles.
    // The `text-*` size branch is gone with it: `text-*` now resolves only
    // through the color rules, so a size is an unknown class with a style
    // suggestion rather than a silent empty declaration.
  ];
}
