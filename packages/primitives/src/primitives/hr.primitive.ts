import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side } from "@spinjs/spinnaret/runtime";

// Equal room above and below; vertical reorients to a column rule, dashed
// only swaps the stroke. Width is the container's business.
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
