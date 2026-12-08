import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive } from "@spinjs/spinnaret/runtime";

// Migrated from the stat sheet: a fixed five-part composition, no
// selections. The row holds stats; each stat stacks title over value
// over description.
export const stat = defineSlotPrimitive("stat", {
  slots: {
    root: {
      base: { display: "flex", flexDirection: "column", gap: tokens.spacing[2] },
    },
    row: {
      base: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: tokens.spacing[2] },
    },
    title: {
      base: { textStyle: "caption-emphasized", color: tokens.color.text_muted },
    },
    value: {
      base: { textStyle: "title", whiteSpace: "nowrap", color: tokens.color.text },
    },
    desc: {
      base: { textStyle: "caption", color: tokens.color.text_muted },
    },
  },
});
