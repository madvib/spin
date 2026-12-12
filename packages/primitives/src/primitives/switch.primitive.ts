import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, div, mul, side, sub, text } from "@spinjs/spinnaret/runtime";

// Switch as an atomic class API. Selections match by class; tags appear only
// in nested refinements.
const thumb = sub(
  sub(tokens.spacing[5], mul(tokens.border.width, 2)),
  div(tokens.spacing[5], 8),
);
export const switchInput = definePrimitive("switch", {
  base: {
      backgroundColor: tokens.color.surface_raised,
      appearance: "none",
      display: "inline-grid",
      gridTemplateColumns: [0, 1, 1],
      position: "relative",
      cursor: "pointer",
      verticalAlign: "middle",
      userSelect: "none",
      justifyItems: "center",
      alignItems: "center",
      padding: 0,
      minHeight: 0,
      width: sub(mul(tokens.spacing[5], 2), mul(tokens.border.width, 2)),
      height: tokens.spacing[5],
      border: side(tokens.border.width, "solid", tokens.color.border_control),
      borderRadius: tokens.switch.radius,
      boxShadow: tokens.switch.shadow,
      transitionProperty: ["grid-template-columns", "background-color", "border-color"],
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
      nest: {
      "&::before": {
        backgroundColor: tokens.color.text,
              borderRadius: tokens.switch.thumb_radius,
              content: text(""),
              gridColumn: 2,
              gridRow: 1,
              display: "block",
              alignSelf: "center",
              height: thumb,
              width: thumb,
              opacity: 0.5,
              transitionProperty: ["background-color"],
              transitionDuration: tokens.motion.duration.fast,
              transitionTimingFunction: tokens.motion.easing.standard
      },
      "&:checked::before": {
        backgroundColor: tokens.color.on_primary, opacity: 1
      },
      "&:is(:disabled, [aria-disabled=\"true\"])::before": {
        backgroundColor: "currentColor"
      }
    }
    },
    variants: {
    size: {
      sm: {
        width: sub(mul(tokens.spacing[4], 2), mul(tokens.border.width, 2)),
        height: tokens.spacing[4],
        nest: { "&::before": { width: sub(sub(tokens.spacing[4], mul(tokens.border.width, 2)), div(tokens.spacing[4], 8)), height: sub(sub(tokens.spacing[4], mul(tokens.border.width, 2)), div(tokens.spacing[4], 8)) } },
      },
      md: {
        width: sub(mul(tokens.spacing[5], 2), mul(tokens.border.width, 2)),
        height: tokens.spacing[5],
        nest: { "&::before": { width: sub(sub(tokens.spacing[5], mul(tokens.border.width, 2)), div(tokens.spacing[5], 8)), height: sub(sub(tokens.spacing[5], mul(tokens.border.width, 2)), div(tokens.spacing[5], 8)) } },
      },
      lg: {
        width: sub(mul(tokens.spacing[6], 2), mul(tokens.border.width, 2)),
        height: tokens.spacing[6],
        nest: { "&::before": { width: sub(sub(tokens.spacing[6], mul(tokens.border.width, 2)), div(tokens.spacing[6], 8)), height: sub(sub(tokens.spacing[6], mul(tokens.border.width, 2)), div(tokens.spacing[6], 8)) } },
      },
    },
  },
  states: {
      checked: {
        backgroundColor: tokens.color.primary,
              color: tokens.color.on_primary,
              borderColor: tokens.switch.checked_border,
              boxShadow: tokens.switch.shadow,
              gridTemplateColumns: [1, 1, 0]
      },
      indeterminate: {
        gridTemplateColumns: [0.5, 1, 0.5]
      },
      focusVisible: {
        borderColor: tokens.color.focus_ring,
              outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
              outlineOffset: tokens.focus.offset
      },
      disabled: {
        cursor: "not-allowed",
              backgroundColor: tokens.color.disabled,
              color: tokens.color.on_disabled,
              borderColor: tokens.color.on_disabled,
              boxShadow: "none"
      }
    },
});
