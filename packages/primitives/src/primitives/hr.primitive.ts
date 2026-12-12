import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side } from "@spinjs/spinnaret/runtime";

// An exclusive divider style over the static rule base. The horizontal rule
// keeps the same breathing room above and below, so it never hugs the block
// before it; vertical reorients to a column rule; dashed only swaps the
// stroke. Width stays the container's business — bound the parent, and the
// rule spans that, not the page.
export const hr = definePrimitive("hr", {
  base: {
    width: "full",
    height: tokens.spacing[0],
    borderWidth: 0,
    marginBlockStart: tokens.spacing[4],
    marginBlockEnd: tokens.spacing[4],
    borderBlockStart: side(tokens.border.width, "solid", tokens.color.border),
  },
  variants: {
    style: {
      vertical: {
        width: "auto",
        borderWidth: 0,
        blockSize: tokens.spacing[8],
        inlineSize: 0,
        marginBlock: 0,
        marginInline: tokens.spacing[4],
        borderInlineStart: side(tokens.border.width, "solid", tokens.color.border),
      },
      dashed: {
        borderBlockStart: side(tokens.border.width, "dashed", tokens.color.border),
      },
    },
  },
});
