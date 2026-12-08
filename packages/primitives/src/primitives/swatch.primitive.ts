import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side, v } from "@spinjs/spinnaret/runtime";
// Migrated from the swatch sheet: the color chip plus sizes. Fill
// arrives as a consumer var, transparent until set.
export const swatch = definePrimitive("swatch", {
  base: {
    display: "inline-block",
    width: tokens.spacing[4],
    height: tokens.spacing[4],
    border: side(tokens.border.width, "solid", tokens.color.border),
    borderRadius: tokens.radius.sm,
    backgroundColor: v("--swatch", "transparent"),
  },
  variants: {
    size: {
      sm: { width: tokens.spacing[3], height: tokens.spacing[3] },
      md: { width: tokens.spacing[4], height: tokens.spacing[4] },
      lg: { width: tokens.spacing[6], height: tokens.spacing[6] },
    },
  },
  defaultVariants: { size: "md" },
});
