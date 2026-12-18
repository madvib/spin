import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, div, insetShadow, mul, pct, polygon, side, text, translate } from "@spinjs/spinnaret/runtime";

// Depth scales geometry, not alpha: full at 1.5, collapsed at 0.
const depthScale = div(tokens.checkbox.depth, 1.5);
const tickInset = div(tokens.spacing[5], 8);
const smTickInset = div(tokens.spacing[4], 8);
const lgTickInset = div(tokens.spacing[6], 8);
const checkedState = {
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
  borderColor: tokens.checkbox.checked_border,
  boxShadow: [
    tokens.checkbox.shadow,
    insetShadow(0, mul(tokens.border.width, depthScale), 0, 0, tokens.color.border),
  ],
};
export const checkbox = definePrimitive("checkbox", {
  base: {
      display: "inline-block",
      position: "relative",
      padding: tokens.spacing[0],
      minHeight: 0,
      cursor: "pointer",
      borderRadius: tokens.radius.sm,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border_strong,
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
      appearance: "none",
      flex: "none",
      verticalAlign: div(mul(tokens.icon.md, -1), 8),
      width: tokens.spacing[5],
      height: tokens.spacing[5],
      backgroundColor: tokens.color.field,
      color: tokens.color.text,
      boxShadow: [
        tokens.checkbox.shadow,
        insetShadow(0, mul(tokens.border.width, depthScale), mul(tokens.border.width, 2, depthScale), 0, tokens.color.border),
        insetShadow(0, mul(tokens.border.width, -1, depthScale), 0, 0, tokens.color.surface_raised),
      ],
      transitionProperty: ["background-color", "box-shadow", "border-color"],
      nest: {
      "&::before": {
        display: "block",
              position: "absolute",
              backgroundColor: "currentColor",
              opacity: tokens.opacity[0],
              content: text(""),
              inset: tickInset,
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
    variants: {
    size: {
      sm: {
        width: tokens.spacing[4],
        height: tokens.spacing[4],
        nest: { "&::before": { inset: smTickInset } },
      },
      md: {
        width: tokens.spacing[5],
        height: tokens.spacing[5],
        nest: { "&::before": { inset: tickInset } },
      },
      lg: {
        width: tokens.spacing[6],
        height: tokens.spacing[6],
        nest: { "&::before": { inset: lgTickInset } },
      },
    },
  },
  states: {
      checked: checkedState,
      indeterminate: checkedState,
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
