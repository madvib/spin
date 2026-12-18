import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive } from "@spinjs/spinnaret/runtime";
import type { StyleDecls } from "@spinjs/spinnaret/runtime";

// Adornment slots overlay the control; its inline padding compensates only
// when one is present (`:has()`), so undecorated fields are untouched.
const adornment: StyleDecls = {
  position: "absolute",
  insetBlockStart: 0,
  insetBlockEnd: 0,
  display: "flex",
  alignItems: "center",
};
const adornmentGlyph: StyleDecls = {
  width: tokens.spacing[4],
  height: tokens.spacing[4],
  flexShrink: 0,
};
export const fieldGroup = defineSlotPrimitive("field-group", {
  slots: {
    root: {
      base: {
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[2],
      },
    },
    label: {
      base: { textStyle: "label", color: tokens.color.text },
    },
    control: {
      base: {
        position: "relative",
        display: "flex",
        alignItems: "center",
        nest: {
          "&:has(> [data-icon], > [data-part=\"icon\"]) > :is(input, textarea, select)": {
            paddingInlineStart: tokens.spacing[10],
          },
          "&:has(> [data-action], > [data-part=\"action\"]) > :is(input, textarea, select)": {
            paddingInlineEnd: tokens.spacing[12],
          },
        },
      },
    },
    icon: {
      base: {
        ...adornment,
        insetInlineStart: tokens.spacing[3],
        pointerEvents: "none",
        color: tokens.color.text_muted,
        nest: {
          "& svg, & img, & [data-icon]": { ...adornmentGlyph },
        },
      },
    },
    action: {
      base: {
        ...adornment,
        insetInlineEnd: tokens.spacing[2],
        gap: tokens.spacing[1],
        nest: {
          "& svg, & img": { ...adornmentGlyph },
        },
      },
    },
    helper: {
      base: { textStyle: "caption", color: tokens.color.text_muted },
    },
    error: {
      base: { textStyle: "caption", color: tokens.color.semantic.error },
    },
  },
});
