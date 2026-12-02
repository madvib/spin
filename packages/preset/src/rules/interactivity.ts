import type { CSSEntries } from "@unocss/core";
import { CONTROL_NO_NEGATIVE } from "@unocss/preset-wind4/utils";
import { FRACTIONS, INTERACTIVITY_UTILITIES } from "../utils/vocabulary.ts";
import { STATIC_DECLS } from "../utils/declarations.ts";
import { staticRules } from "../utils/factories.ts";
import { named, type SpinRule, type ThemeContext } from "../utils/lookup.ts";

export const INTERACTIVITY_NAMES: readonly string[] = INTERACTIVITY_UTILITIES;

export const TRANSLATE_KEYWORDS: Readonly<Record<string, string>> = {
  px: "1px",
  full: "100%",
  ...FRACTIONS,
};

const TRANSLATE_AUTOCOMPLETE = `translate-(x|y)-($spacing|px|full|${Object.keys(FRACTIONS).join("|")})`;

export function interactivityRules(): SpinRule[] {
  return [
    ...staticRules([...INTERACTIVITY_NAMES], STATIC_DECLS),
    [
      /^translate-([xy])-(.+)$/,
      ([, axis, name]: string[], ctx?: ThemeContext) => {
        const value = Object.hasOwn(TRANSLATE_KEYWORDS, name)
          ? TRANSLATE_KEYWORDS[name]
          : named(ctx, "spacing", name);
        if (value === undefined) return undefined;
        const body: CSSEntries = [
          [`--spin-translate-${axis}`, value],
          [
            "translate",
            "var(--spin-translate-x, 0) var(--spin-translate-y, 0)",
            CONTROL_NO_NEGATIVE,
          ],
        ];
        return body;
      },
      { autocomplete: TRANSLATE_AUTOCOMPLETE },
    ],
  ];
}
