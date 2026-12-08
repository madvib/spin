import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "@spinjs/spinnaret/runtime";

// Migrated from the fieldset elements: fieldset as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const fieldset = definePrimitive("fieldset", {
  base: {
      width: "full",
      minWidth: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "stretch",
      gap: tokens.spacing[4],
      borderRadius: tokens.radius.surface,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      paddingTop: tokens.spacing[3],
      paddingInline: tokens.spacing[4],
      paddingBottom: tokens.spacing[4],
      nest: {
      "& > legend": {
        display: "inline-flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              fontFamily: tokens.element.legend.type.family,
              fontSize: tokens.element.legend.type.size,
              fontWeight: tokens.element.legend.type.weight,
              letterSpacing: tokens.element.legend.type.tracking,
              lineHeight: tokens.element.legend.type.leading,
              paddingInline: tokens.spacing[2]
      }
    }
    },
});
