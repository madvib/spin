import type { SpinRule } from "../utils/lookup.ts";
import { primitiveRules } from "./primitives/index.ts";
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
import { namedTypeRules } from "./type.ts";
import { typographyRules } from "./typography.ts";

export function spinRules(roots: readonly string[], opacitySteps: readonly string[] = [], primitiveRoots: readonly string[] = roots): SpinRule[] {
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
    ...primitiveRules(primitiveRoots),
    ...shadowRules(),
    ...componentRules(roots),
    ...iconRules(roots),
  ];
}
