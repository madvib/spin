import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side } from "@spinjs/spinnaret/runtime";

// A styled scroll container: thin standard scrollbar where supported,
// token-sized webkit bar with a thumb in the scrollbar thumb color.
export const scrollArea = definePrimitive("scroll-area", {
  base: {
    minWidth: 0,
    maxWidth: "full",
    overflowY: "auto",
    overflowX: "hidden",
    scrollbarWidth: "thin",
    nest: {
      "&::-webkit-scrollbar": { width: tokens.scrollbar.width, height: tokens.scrollbar.width },
      "&::-webkit-scrollbar-thumb": {
        backgroundColor: tokens.scrollbar.thumb,
        borderRadius: tokens.radius.full,
      },
      "&::-webkit-scrollbar-track": { backgroundColor: "transparent" },
    },
  },
  variants: {
    axis: {
      horizontal: { overflowX: "auto" },
    },
  },
  states: {
    focusVisible: {
      outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
      outlineOffset: tokens.focus.offset,
    },
  },
});
