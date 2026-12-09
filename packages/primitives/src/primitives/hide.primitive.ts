import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, inset, pct, side } from "@spinjs/spinnaret/runtime";

// Migrated from the a11y sheet: visually-hidden content that reveals on
// any focus (skip links, screen-reader-only labels); the focus ring
// itself appears only on :focus-visible, so mouse focus reveals bare.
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
