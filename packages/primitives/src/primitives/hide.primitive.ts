import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, inset, pct, side } from "@spinjs/spinnaret/runtime";

// Visually-hidden content that reveals to keyboard focus. Skip links and
// screen-reader-only labels call this; mouse focus never un-hides.
export const hide = definePrimitive("hide", {
  base: {
    position: "absolute",
    overflow: "hidden",
    whiteSpace: "nowrap",
    clipPath: inset(pct(50)),
    width: tokens.border.width,
    height: tokens.border.width,
    transitionProperty: "none",
  },
  states: {
    focusVisible: {
      position: "static",
      overflow: "visible",
      width: "auto",
      height: "auto",
      clipPath: "none",
      outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
      outlineOffset: tokens.focus.offset,
    },
  },
});
