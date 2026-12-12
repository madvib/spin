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

// The indeterminate sweep (local vars, gradient, keyframes animation) is one
// shared body: the class selection carries it nested, the native
// :indeterminate static rule spreads it. Selections match by class; tags
// appear only in nested refinements.
const sweepVars: DeclVars = {
  "--progress-sweep-from": "transparent",
  "--progress-sweep-to": tokens.color.primary,
};

const classSweepFill = {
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
// Nest bodies take declarations only (no vars), so the native
// :indeterminate rule carries the sweep with literal stops.
const nativeSweepFill = {
  backgroundImage: linearGradient(
    90,
    ["transparent", 0, pct(33)],
    [tokens.color.primary, pct(42), pct(58)],
    ["transparent", pct(67), pct(100)],
  ),
  backgroundSize: [pct(300), pct(100)],
  backgroundRepeat: "no-repeat",
  animation: animate(
    "progress-indeterminate",
    tokens.motion.duration.loop,
    tokens.motion.easing.linear,
  ),
};

export const indeterminateBody: StyleDecls = { vars: sweepVars, ...classSweepFill };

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
    nest: {
      "progress&::-webkit-progress-bar": {
        display: "block",
        width: "full",
        backgroundColor: "transparent",
        borderWidth: 0,
        borderRadius: tokens.radius.none,
        height: "full",
        WebkitAppearance: "none",
      },
      "progress&::-webkit-progress-value": {
        borderRadius: tokens.radius.full,
        backgroundColor: tokens.color.primary,
        WebkitAppearance: "none",
      },
      "progress&::-moz-progress-bar": {
        borderRadius: tokens.radius.full,
        backgroundColor: tokens.color.primary,
        MozAppearance: "none",
      },
      "progress&:indeterminate": { ...nativeSweepFill },
      "progress&:indeterminate::-webkit-progress-bar": { WebkitAppearance: "none", ...clearBar },
      "progress&:indeterminate::-moz-progress-bar": { MozAppearance: "none", ...clearBar },
      "progress&:indeterminate::-webkit-progress-value": { WebkitAppearance: "none", ...clearBar },
      "&[aria-busy=\"true\"]": { position: "relative" },
      "&[aria-busy=\"true\"]::before": {
        content: text(""),
        position: "absolute",
        height: tokens.spacing[1],
        backgroundColor: tokens.color.primary,
        insetInline: 0,
        insetBlockStart: 0,
        transformOrigin: "left",
        animation: animate(
          "progress-busy",
          tokens.motion.duration.loop,
          tokens.motion.easing.linear,
        ),
      },
    },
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
    striped: {
      true: {
        nest: {
          "progress&::-webkit-progress-value": {
            backgroundImage: linearGradient(90, [tokens.color.surface_raised, pct(0.0), pct(6.25)], [tokens.color.primary, pct(6.25), pct(12.5)], [tokens.color.surface_raised, pct(12.5), pct(18.75)], [tokens.color.primary, pct(18.75), pct(25.0)], [tokens.color.surface_raised, pct(25.0), pct(31.25)], [tokens.color.primary, pct(31.25), pct(37.5)], [tokens.color.surface_raised, pct(37.5), pct(43.75)], [tokens.color.primary, pct(43.75), pct(50.0)], [tokens.color.surface_raised, pct(50.0), pct(56.25)], [tokens.color.primary, pct(56.25), pct(62.5)], [tokens.color.surface_raised, pct(62.5), pct(68.75)], [tokens.color.primary, pct(68.75), pct(75.0)], [tokens.color.surface_raised, pct(75.0), pct(81.25)], [tokens.color.primary, pct(81.25), pct(87.5)], [tokens.color.surface_raised, pct(87.5), pct(93.75)], [tokens.color.primary, pct(93.75), pct(100.0)]),
          },
          "progress&::-moz-progress-bar": {
            backgroundImage: linearGradient(90, [tokens.color.surface_raised, pct(0.0), pct(6.25)], [tokens.color.primary, pct(6.25), pct(12.5)], [tokens.color.surface_raised, pct(12.5), pct(18.75)], [tokens.color.primary, pct(18.75), pct(25.0)], [tokens.color.surface_raised, pct(25.0), pct(31.25)], [tokens.color.primary, pct(31.25), pct(37.5)], [tokens.color.surface_raised, pct(37.5), pct(43.75)], [tokens.color.primary, pct(43.75), pct(50.0)], [tokens.color.surface_raised, pct(50.0), pct(56.25)], [tokens.color.primary, pct(56.25), pct(62.5)], [tokens.color.surface_raised, pct(62.5), pct(68.75)], [tokens.color.primary, pct(68.75), pct(75.0)], [tokens.color.surface_raised, pct(75.0), pct(81.25)], [tokens.color.primary, pct(81.25), pct(87.5)], [tokens.color.surface_raised, pct(87.5), pct(93.75)], [tokens.color.primary, pct(93.75), pct(100.0)]),
          },
        },
      },
    },
    size: {
      sm: { height: tokens.spacing[1] },
      md: { height: tokens.spacing[2] },
      lg: { height: tokens.spacing[3] },
    },
  },
});
