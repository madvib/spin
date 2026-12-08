import { tokens } from "@spinjs/theme/tokens";
import {
  animate,
  definePrimitive,
  linearGradient,
  pct,
  text,
  v,
} from "@spinjs/spinnaret/runtime";
import type { DeclVars, StyleDecls } from "@spinjs/spinnaret/runtime";

// Migrated from the progress sheet. The indeterminate sweep (local vars,
// gradient, keyframes animation) is one shared body: the class selection
// carries it nested, the native :indeterminate static rule spreads it.
// Selections match by class; tags appear only in nested refinements.
const sweepVars: DeclVars = {
  "--progress-sweep-from": "transparent",
  "--progress-sweep-to": tokens.color.primary,
};

const sweepFill: Pick<
  StyleDecls,
  "backgroundImage" | "backgroundSize" | "backgroundRepeat" | "animation"
> = {
  backgroundImage: linearGradient(
    90,
    [v("--progress-sweep-from"), 0, pct(33)],
    [v("--progress-sweep-to"), pct(42), pct(58)],
    [v("--progress-sweep-from"), pct(67), pct(100)],
  ),
  backgroundSize: [pct(300), pct(100)],
  backgroundRepeat: "no-repeat",
  animation: animate(
    "progress-indeterminate",
    tokens.motion.duration.loop,
    tokens.motion.easing.linear,
  ),
};

export const indeterminateBody: StyleDecls = { vars: sweepVars, ...sweepFill };

const clearBar: StyleDecls = { backgroundColor: "transparent" };

export const progress = definePrimitive("progress", {
  base: {
    display: "block",
    width: "full",
    height: tokens.spacing[2],
    borderRadius: tokens.radius.full,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.field,
    overflow: "hidden",
    appearance: "none",
    WebkitAppearance: "none",
    MozAppearance: "none",
  },
  variants: {
    indeterminate: {
      true: {
        ...indeterminateBody,
        nest: {
          "progress&::-webkit-progress-bar": { WebkitAppearance: "none", ...clearBar },
          "progress&::-moz-progress-bar": { MozAppearance: "none", ...clearBar },
          "progress&::-webkit-progress-value": { WebkitAppearance: "none", ...clearBar },
        },
      },
    },
  },
});
