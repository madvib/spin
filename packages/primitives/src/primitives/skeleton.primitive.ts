import { tokens } from "@spinjs/theme/tokens";
import { animate, definePrimitive, mix } from "@spinjs/spinnaret/runtime";

// Migrated from the skeleton sheet. Shapes select on the root; the
// pulse names its keyframes through the animation manifest.
export const skeleton = definePrimitive("skeleton", {
  base: {
    display: "block",
    borderRadius: tokens.radius.sm,
    backgroundColor: mix(tokens.color.surface_sunken, tokens.color.text_muted, 88),
    animation: animate(
      "spin-skeleton-pulse",
      tokens.motion.duration.loop,
      tokens.motion.easing.standard,
    ),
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
