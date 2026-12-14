import { tokens } from "@spinjs/theme/tokens";
import { animate, definePrimitive, mix, mul } from "@spinjs/spinnaret/runtime";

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
        height: mul(tokens.font.style.body.size, tokens.font.style.body.leading),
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
