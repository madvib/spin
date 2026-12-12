import { tokens } from "@spinjs/theme/tokens";
import { animate, definePrimitive, mul } from "@spinjs/spinnaret/runtime";

// A spinner ring: track border in the strong border color, the top arc
// in primary, rotating on the spin keyframes. Sizes step the ring and
// its stroke together.
export const loader = definePrimitive("loader", {
  base: {
    display: "inline-block",
    flexShrink: 0,
    width: tokens.spacing[5],
    height: tokens.spacing[5],
    borderRadius: tokens.radius.full,
    borderWidth: mul(tokens.border.width, 2),
    borderStyle: "solid",
    borderColor: tokens.color.border,
    borderTopColor: tokens.color.primary,
    animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear),
  },
  variants: {
    size: {
      sm: {
        width: tokens.spacing[4],
        height: tokens.spacing[4],
        borderWidth: tokens.border.width,
      },
      md: {
        width: tokens.spacing[5],
        height: tokens.spacing[5],
        borderWidth: mul(tokens.border.width, 2),
      },
      lg: {
        width: tokens.spacing[7],
        height: tokens.spacing[7],
        borderWidth: mul(tokens.border.width, 3),
      },
    },
  },
  defaultVariants: { size: "md" },
});
