import type { Variant } from "@unocss/core";
import type { Theme } from "@spinjs/theme/theme-types";
import type { SpinRule } from "../utils/lookup.ts";
import { spinVariants } from "../variants/index.ts";
import { createUtilityResolver, type UtilityResolver } from "./primitives/compile-sheet.ts";
import { primitiveRules, type PrimitiveRuleOptions } from "./primitives/index.ts";
import { internalControlSizingRules } from "./sizing.ts";
import { elementTypeRules, namedTypeRules } from "./type.ts";
import { borderRules } from "./border.ts";
import { colorRules } from "./color.ts";
import { componentRules } from "./component.ts";
import { iconRules } from "./primitives/icon.ts";
import { displayRules } from "./display.ts";
import { divideRules } from "./divide.ts";
import { gridRules } from "./grid.ts";
import { interactivityRules } from "./interactivity.ts";
import { layoutRules } from "./layout.ts";
import { listRules } from "./list.ts";
import { opacityRules } from "./opacity.ts";
import { overflowRules } from "./overflow.ts";
import { positionRules } from "./position.ts";
import { radiusRules } from "./radius.ts";
import { shadowRules } from "./shadow.ts";
import { sizingRules } from "./sizing.ts";
import { spacingRules } from "./spacing.ts";
import { stackingRules } from "./stacking.ts";
import { textRules } from "./text.ts";
import { transitionRules } from "./transitions.ts";
import { typographyRules } from "./typography.ts";

export function spinRules(
  roots: readonly string[],
  opacitySteps: readonly string[] = [],
  primitiveRoots: readonly string[] = roots,
  primitiveOptions: PrimitiveRuleOptions = {},
): SpinRule[] {
  let fallbackResolver: UtilityResolver | undefined;
  const resolveUtility: UtilityResolver =
    primitiveOptions.resolveUtility ??
    ((util, theme) => {
      if (fallbackResolver === undefined) {
        fallbackResolver = createUtilityResolver(
          [
            ...spinRules([], opacitySteps, [], { includeProse: false }),
            ...internalControlSizingRules(),
            ...elementTypeRules(),
          ],
          spinVariants() as Variant<Theme>[],
        );
      }
      return fallbackResolver(util, theme);
    });
  const resolvedOptions: PrimitiveRuleOptions = {
    ...primitiveOptions,
    resolveUtility,
  };
  return [
    ...layoutRules(),
    ...listRules(),
    ...displayRules(),
    ...gridRules(),
    ...opacityRules(opacitySteps),
    ...overflowRules(),
    ...textRules(),
    ...stackingRules(),
    ...transitionRules(),
    ...interactivityRules(),
    ...divideRules(),
    ...borderRules(),
    ...positionRules(),
    ...colorRules(),
    ...spacingRules(),
    ...sizingRules(),
    ...typographyRules(),
    ...namedTypeRules(),
    ...radiusRules(),
    ...primitiveRules(primitiveRoots, resolvedOptions),
    ...shadowRules(),
    ...componentRules(roots),
    ...iconRules(roots),
  ];
}

/** The rules a project ships when it imports primitives without utilities. */
export function primitiveOnlyRules(
  componentRoots: readonly string[],
  primitiveRoots: readonly string[],
  primitiveOptions: PrimitiveRuleOptions,
): SpinRule[] {
  return [
    ...primitiveRules(primitiveRoots, primitiveOptions),
    ...componentRules(componentRoots),
    ...iconRules(componentRoots),
  ];
}
