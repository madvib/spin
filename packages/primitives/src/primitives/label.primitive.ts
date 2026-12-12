import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, text } from "@spinjs/spinnaret/runtime";

// Migrated from the label elements: label as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const label = definePrimitive("label", {
  base: {
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacing[1],
      fontFamily: tokens.element.label.type.family,
      fontSize: tokens.element.label.type.size,
      fontWeight: tokens.element.label.type.weight,
      letterSpacing: tokens.element.label.type.tracking,
      lineHeight: tokens.element.label.type.leading,
      color: tokens.color.text,
      nest: {
      "&:has(> input:is([type=\"checkbox\"], [type=\"radio\"]))": {
        flexDirection: "row",
              alignItems: "center",
              width: "fit",
              cursor: "pointer",
              gap: tokens.spacing[2]
      }
    }
    },
  variants: {
    required: {
      true: {
        nest: {
          "&::after": {
            content: text("*"),
            color: tokens.color.semantic.error,
            marginInlineStart: tokens.spacing[1],
          },
        },
      },
    },
  },
});
