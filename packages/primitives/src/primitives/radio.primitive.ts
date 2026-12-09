import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, div, mul, pct, side, sub, text } from "@spinjs/spinnaret/runtime";

// Migrated from the radio elements: radio as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const radio = definePrimitive("radio", {
  base: {
      display: "inline-block",
      position: "relative",
      cursor: "pointer",
      minHeight: 0,
      padding: tokens.spacing[0],
      backgroundColor: tokens.color.field,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border_control,
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
      appearance: "none",
      verticalAlign: "middle",
      flex: "none",
      width: tokens.spacing[4],
      height: tokens.spacing[4],
      borderRadius: pct(50),
      transitionProperty: ["background-color", "border-color"],
      nest: {
      "&::after": {
        position: "absolute",
              margin: "auto",
              top: tokens.spacing[0],
              right: tokens.spacing[0],
              bottom: tokens.spacing[0],
              left: tokens.spacing[0],
              backgroundColor: tokens.color.primary,
              transitionDuration: tokens.motion.duration.fast,
              transitionTimingFunction: tokens.motion.easing.standard,
              content: text(""),
              borderRadius: pct(50),
              width: div(sub(tokens.spacing[4], mul(tokens.border.width, 2)), 2),
              height: div(sub(tokens.spacing[4], mul(tokens.border.width, 2)), 2),
              scale: 0,
              transitionProperty: ["scale"]
      },
      "&:checked::after": {
        scale: 1
      },
      "&:is(:disabled, [aria-disabled=\"true\"])::after": {
        backgroundColor: "currentColor"
      }
    }
    },
    states: {
      checked: {
        borderColor: tokens.color.primary
      },
      focusVisible: {
        borderColor: tokens.color.focus_ring,
              outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
              outlineOffset: tokens.focus.offset
      },
      disabled: {
        cursor: "not-allowed",
              boxShadow: "none",
              backgroundColor: tokens.color.disabled,
              color: tokens.color.on_disabled,
              borderColor: tokens.color.on_disabled
      }
    },
});
