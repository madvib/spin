import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, flex } from "@spinjs/spinnaret/runtime";

// Migrated from the stat sheet: a fixed five-part composition, no
// selections. The row holds stats; each stat stacks title over value
// over description.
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
      base: { textStyle: "title", whiteSpace: "nowrap", color: tokens.color.text },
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
