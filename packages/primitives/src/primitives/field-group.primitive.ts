import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive } from "@spinjs/spinnaret/runtime";

// The composite around a field control: label, adorned control, helper or
// error text. The control slot is the positioning context for adornments;
// icon/action slots overlay it and the control's inline padding compensates
// only when one is present (`:has()`), so undecorated fields are untouched.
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
        position: "absolute",
        insetInlineStart: tokens.spacing[3],
        insetBlockStart: 0,
        insetBlockEnd: 0,
        display: "flex",
        alignItems: "center",
        pointerEvents: "none",
        color: tokens.color.text_muted,
        nest: {
          "& svg, & img, & [data-icon]": {
            width: tokens.spacing[4],
            height: tokens.spacing[4],
            flexShrink: 0,
          },
        },
      },
    },
    action: {
      base: {
        position: "absolute",
        insetInlineEnd: tokens.spacing[2],
        insetBlockStart: 0,
        insetBlockEnd: 0,
        display: "flex",
        alignItems: "center",
        gap: tokens.spacing[1],
        nest: {
          "& svg, & img": {
            width: tokens.spacing[4],
            height: tokens.spacing[4],
            flexShrink: 0,
          },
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
