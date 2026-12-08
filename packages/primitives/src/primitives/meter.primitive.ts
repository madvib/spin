import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive } from "@spinjs/spinnaret/runtime";

// Migrated from the meter elements: meter as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const meter = definePrimitive("meter", {
  base: {
      display: "block",
      width: "full",
      height: tokens.spacing[2],
      textStyle: "label",
      backgroundColor: tokens.color.field,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      borderRadius: tokens.radius.sm,
      overflow: "hidden",
      WebkitAppearance: "none",
      MozAppearance: "none",
      appearance: "none",
      backgroundImage: "none",
      nest: {
      "&::-webkit-meter-bar": {
        backgroundColor: "transparent",
              borderWidth: 0,
              borderRadius: tokens.radius.none,
              height: "full"
      },
      "&::-webkit-meter-optimum-value": {
        backgroundColor: tokens.color.semantic.success, WebkitAppearance: "none"
      },
      "&::-webkit-meter-suboptimum-value": {
        backgroundColor: tokens.color.semantic.warning, WebkitAppearance: "none"
      },
      "&::-webkit-meter-even-less-good-value": {
        backgroundColor: tokens.color.semantic.error, WebkitAppearance: "none"
      },
      "&::-moz-meter-bar": {
        backgroundColor: tokens.color.semantic.success,
              borderRadius: tokens.radius.sm,
              MozAppearance: "none"
      },
      "&:-moz-meter-sub-optimum::-moz-meter-bar": {
        backgroundColor: tokens.color.semantic.warning,
              borderRadius: tokens.radius.sm,
              MozAppearance: "none"
      },
      "&:-moz-meter-sub-sub-optimum::-moz-meter-bar": {
        backgroundColor: tokens.color.semantic.error,
              borderRadius: tokens.radius.sm,
              MozAppearance: "none"
      }
    }
    },
});
