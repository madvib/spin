import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, flex } from "@spinjs/spinnaret/runtime";

// A metric, its context, and its movement. Each stat stacks a muted title
// over the figure over a meta line: the delta (a signed change, toned by
// what the movement means — down can be good) beside the description that
// names the comparison window. The row lays stats out as equal-basis
// columns that wrap, so a grid of metrics stays comparable at any width.
export const stat = defineSlotPrimitive("stat", {
  slots: {
    root: {
      base: {
        display: "flex",
        minWidth: 0,
        flexDirection: "column",
        gap: tokens.spacing[1],
        overflowWrap: "anywhere",
      },
    },
    row: {
      base: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "start",
        gap: tokens.spacing[4],
        nest: {
          "& > *": { minWidth: 0, flex: flex(1, 1, tokens.spacing[36]) },
        },
      },
    },
    title: {
      base: { textStyle: "caption-emphasized", color: tokens.color.text_muted },
    },
    value: {
      base: {
        textStyle: "title",
        fontVariantNumeric: "tabular-nums",
        color: tokens.color.text,
      },
    },
    delta: {
      base: {
        display: "inline-flex",
        alignItems: "baseline",
        gap: tokens.spacing[1],
        textStyle: "caption-emphasized",
        fontVariantNumeric: "tabular-nums",
        color: tokens.color.text_muted,
      },
      variants: {
        tone: {
          success: { color: tokens.color.semantic.success },
          danger: { color: tokens.color.semantic.error },
          warning: { color: tokens.color.semantic.warning },
          neutral: { color: tokens.color.text_muted },
        },
      },
    },
    desc: {
      base: { textStyle: "caption", color: tokens.color.text_muted },
    },
  },
});
