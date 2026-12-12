import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side, v } from "@spinjs/spinnaret/runtime";
// A color tile: a rounded square with a strong edge so pale
// fills stay legible on any surface, sized for inline legends through
// palette tiles. Fill arrives as a consumer var, transparent until set —
// point it at a theme color (`--swatch: var(--color-primary)`) and the
// tile follows the theme.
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
