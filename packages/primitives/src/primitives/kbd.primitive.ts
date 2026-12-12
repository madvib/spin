import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, outset, side } from "@spinjs/spinnaret/runtime";

// Kbd as an atomic class API. Selections match by class; tags appear only in
// nested refinements.
export const kbd = definePrimitive("kbd", {
  base: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      textStyle: "code",
      borderRadius: tokens.radius.sm,
      backgroundColor: tokens.color.surface_raised,
      whiteSpace: "nowrap",
      lineHeight: 1,
      paddingBlock: tokens.spacing[1],
      paddingInline: tokens.spacing[2],
      color: tokens.color.text,
      border: side(tokens.border.width, "solid", tokens.color.border),
      boxShadow: outset(0, tokens.border.width, 0, 0, tokens.color.border)
    },
});
