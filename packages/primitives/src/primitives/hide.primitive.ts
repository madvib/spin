import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, inset, pct, side } from "@spinjs/spinnaret/runtime";

// Visually hidden until any focus; the ring appears only on
// :focus-visible, so mouse focus reveals bare.
export const hide = definePrimitive("hide", {
  base: {
    position: "absolute",
    overflow: "hidden",
    whiteSpace: "nowrap",
    clipPath: inset(pct(50)),
    width: tokens.border.width,
    height: tokens.border.width,
    transitionProperty: "none",
    nest: {
      "&:focus": {
        position: "static",
        overflow: "visible",
        width: "auto",
        height: "auto",
        clipPath: "none",
      },
    },
  },
  states: {
    focusVisible: {
      outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
      outlineOffset: tokens.focus.offset,
    },
  },
});
