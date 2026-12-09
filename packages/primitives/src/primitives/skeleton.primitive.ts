import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, mix, v } from "@spinjs/spinnaret/runtime";

// Migrated from the skeleton sheet. Shapes select on the root; the
// pulse names its keyframes through the animation manifest, timed by
// motion.duration.loop with motion.duration.slow as the fallback a
// theme that predates the loop step spends (the sheet's var() fallback).
export const skeleton = definePrimitive("skeleton", {
  base: {
    display: "block",
    borderRadius: tokens.radius.sm,
    backgroundColor: mix(tokens.color.surface_sunken, tokens.color.text_muted, 88),
    animationName: "spin-skeleton-pulse",
    animationDuration: v("--motion-duration-loop", tokens.motion.duration.slow),
    animationTimingFunction: tokens.motion.easing.standard,
    animationIterationCount: "infinite",
  },
  variants: {
    shape: {
      text: {
        width: "full",
        borderRadius: tokens.radius.full,
        textStyle: "body",
        height: tokens.icon.md,
        marginBlockEnd: tokens.spacing[2],
      },
      circle: {
        borderRadius: tokens.radius.full,
        width: tokens.avatar.md,
        height: tokens.avatar.md,
      },
    },
  },
});
