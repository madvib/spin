import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, flex, mul } from "@spinjs/spinnaret/runtime";

// The row plus structural item rules. First/last rounding, sibling overlap,
// and focus elevation nest under the item; children layout nests under the
// root.
export const join = defineSlotPrimitive("join", {
  slots: {
    root: {
      base: {
        display: "inline-flex",
        alignItems: "stretch",
        nest: {
          "> *": { borderRadius: tokens.radius.none, width: "auto", flex: flex(1, 1, "auto") },
        },
      },
      variants: {
        orientation: {
          vertical: {
            flexDirection: "column",
            alignItems: "stretch",
            nest: {
              "> *": { width: "auto", flex: "none" },
            },
          },
        },
      },
    },
    item: {
      base: {
        borderRadius: tokens.radius.none,
        boxShadow: "none",
        nest: {
          '&[aria-pressed="true"]': {
            backgroundColor: tokens.color.selected,
            color: tokens.color.on_selected,
          },
          "&:first-child": {
            borderStartStartRadius: tokens.radius.control,
            borderEndStartRadius: tokens.radius.control,
          },
          "&:last-child": {
            borderStartEndRadius: tokens.radius.control,
            borderEndEndRadius: tokens.radius.control,
          },
          "& + .join-item": { marginInlineStart: mul(-1, tokens.border.width) },
          "&:focus, &:focus-visible, &:focus-within": { position: "relative", zIndex: 1 },
        },
      },
      variants: {
        orientation: {
          vertical: {
            nest: {
              "&:first-child": {
                borderEndStartRadius: tokens.radius.none,
                borderStartEndRadius: tokens.radius.control,
              },
              "&:last-child": {
                borderStartEndRadius: tokens.radius.none,
                borderEndStartRadius: tokens.radius.control,
              },
              "& + .join-item": {
                marginInlineStart: 0,
                marginBlockStart: mul(-1, tokens.border.width),
              },
            },
          },
        },
      },
    },
  },
});
