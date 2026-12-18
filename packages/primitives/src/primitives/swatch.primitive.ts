import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side, v } from "@spinjs/spinnaret/runtime";
// Color tile: strong edge keeps pale fills legible; fill arrives via the
// --swatch consumer var (transparent until set).
export const swatch = definePrimitive("swatch", {
  base: {
    display: "inline-block",
    flexShrink: 0,
    width: tokens.spacing[7],
    height: tokens.spacing[7],
    border: side(tokens.border.width, "solid", tokens.color.border_strong),
    borderRadius: tokens.radius.md,
    backgroundColor: v("--swatch", "transparent"),
  },
  variants: {
    size: {
      sm: { width: tokens.spacing[5], height: tokens.spacing[5], borderRadius: tokens.radius.sm },
      md: { width: tokens.spacing[7], height: tokens.spacing[7], borderRadius: tokens.radius.md },
      lg: { width: tokens.spacing[10], height: tokens.spacing[10], borderRadius: tokens.radius.lg },
    },
  },
  defaultVariants: { size: "md" },
});
