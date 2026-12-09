import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, div, insetShadow, mul, pct, polygon, side, text, translate } from "@spinjs/spinnaret/runtime";

// Migrated from the checkbox elements: checkbox as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const checkbox = definePrimitive("checkbox", {
  base: {
      display: "inline-block",
      position: "relative",
      padding: tokens.spacing[0],
      minHeight: 0,
      cursor: "pointer",
      borderRadius: tokens.radius.sm,
      borderColor: tokens.color.border_control,
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
      appearance: "none",
      flex: "none",
      verticalAlign: div(mul(tokens.icon.md, -1), 8),
      width: tokens.spacing[4],
      height: tokens.spacing[4],
      color: tokens.color.text,
      boxShadow: [
        insetShadow(0, tokens.border.width, tokens.border.width, 0, tokens.color.border),
        insetShadow(0, mul(tokens.border.width, -1), 0, 0, tokens.color.surface_raised),
      ],
      transitionProperty: ["background-color", "box-shadow", "border-color"],
      nest: {
      "&::before": {
        display: "block",
              position: "absolute",
              backgroundColor: "currentColor",
              opacity: tokens.opacity[0],
              content: text(""),
              inset: div(tokens.spacing[4], 8),
              rotate: 45,
              transformOrigin: "center",
              clipPath: polygon([[pct(20), pct(100)], [pct(20), pct(80)], [pct(50), pct(80)], [pct(50), pct(80)], [pct(70), pct(80)], [pct(70), pct(100)]]),
              transitionProperty: ["clip-path", "opacity", "scale"],
              transitionDuration: tokens.motion.duration.fast,
              transitionTimingFunction: tokens.motion.easing.standard,
              transitionDelay: tokens.motion.duration.fast
      },
      "&:checked::before": [
        {
          opacity: tokens.opacity[100],
                translate: translate(0, mul(-1, tokens.border.width)),
                clipPath: polygon([[pct(20), pct(100)], [pct(20), pct(80)], [pct(50), pct(80)], [pct(50), pct(0)], [pct(70), pct(0)], [pct(70), pct(100)]])
        },
        {
          at: "starting-style",
                opacity: tokens.opacity[0],
                clipPath: polygon([[pct(20), pct(100)], [pct(20), pct(80)], [pct(50), pct(80)], [pct(50), pct(80)], [pct(70), pct(80)], [pct(70), pct(100)]])
        }
      ],
      "&:indeterminate::before": {
        opacity: tokens.opacity[100],
              rotate: 0,
              scale: [1, 0.5],
              clipPath: polygon([[pct(20), pct(100)], [pct(20), pct(80)], [pct(50), pct(80)], [pct(50), pct(80)], [pct(80), pct(80)], [pct(80), pct(100)]])
      }
    }
    },
    states: {
      checked: {
        backgroundColor: tokens.color.primary,
              color: tokens.color.on_primary,
              borderColor: tokens.color.primary,
              boxShadow: [
                insetShadow(0, tokens.spacing[2], tokens.spacing[1], 0, tokens.color.surface_raised),
                insetShadow(0, tokens.border.width, 0, 0, tokens.color.border),
              ]
      },
      indeterminate: {
        backgroundColor: tokens.color.primary,
              color: tokens.color.on_primary,
              borderColor: tokens.color.primary,
              boxShadow: [
                insetShadow(0, tokens.spacing[2], tokens.spacing[1], 0, tokens.color.surface_raised),
                insetShadow(0, tokens.border.width, 0, 0, tokens.color.border),
              ]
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
