import { tokens } from "@spinjs/theme/tokens";
import { add, definePrimitive, side } from "@spinjs/spinnaret/runtime";

// Migrated from the field sheet: the control base as a class, called on
// the input, select, or textarea itself. Type refinements nest under the
// selection; tags appear only in nested refinements.
export const field = definePrimitive("field", {
  base: {
    width: "full",
    minWidth: 0,
    minHeight: tokens.height.control,
    backgroundColor: tokens.color.field,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border_strong,
    borderRadius: tokens.radius.control,
    paddingInline: tokens.spacing[3],
    paddingBlock: tokens.spacing[2],
    textStyle: "body-sm",
    color: tokens.color.text,
    transitionDuration: tokens.motion.duration.fast,
    transitionTimingFunction: tokens.motion.easing.standard,
    transitionProperty: ["color", "background-color", "border-color", "outline"],
    nest: {
      // Native menu selects add their own vertical inset outside the text line.
      'select&:not([multiple]):is(:not([size]), [size="1"])': {
        paddingBlock: tokens.spacing[0],
      },
      'input&:is([type="submit"], [type="reset"], [type="button"], [type="file"], [type="image"], [type="hidden"])':
        { padding: tokens.spacing[0], width: "auto" },
      'input&:is([type="submit"], [type="reset"], [type="button"])': {
        boxShadow: tokens.shadow.control,
        cursor: "pointer",
        textAlign: "center",
        userSelect: "none",
        verticalAlign: "middle",
        touchAction: "manipulation",
        WebkitTapHighlightColor: "transparent",
      },
      "textarea&": {
        display: "block",
        borderRadius: tokens.radius.surface,
        resize: "vertical",
        minHeight: add(tokens.spacing[16], tokens.spacing[4]),
      },
      "&::placeholder": { color: tokens.color.text_muted, opacity: tokens.opacity[100] },
      '&[aria-invalid]:not([aria-invalid="true"]):not([aria-invalid="false"])': {
        borderColor: tokens.color.primary,
      },
      '&[aria-invalid="false"]': { borderColor: tokens.color.semantic.success },
      '&[aria-invalid="true"]': { borderColor: tokens.color.semantic.error },
      "&:focus:not(:focus-visible)": { outline: "none" },
      "&:focus": {
        borderColor: tokens.color.focus_ring,
        outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
        outlineOffset: tokens.focus.offset,
      },
      "&[type='number']::-webkit-outer-spin-button, &[type='number']::-webkit-inner-spin-button": {
        WebkitAppearance: "none",
        margin: 0,
      },
      "&[type='number']": { appearance: "textfield", MozAppearance: "textfield" },
    },
  },
  variants: {
    size: {
      sm: {
        textStyle: "body-sm",
        paddingInline: tokens.spacing[2],
        paddingBlock: tokens.spacing[1],
        minHeight: tokens.height.control_sm,
        nest: {
          "textarea&": { minHeight: 0 },
        },
      },
      md: {
        textStyle: "body-sm",
        paddingInline: tokens.spacing[3],
        paddingBlock: tokens.spacing[2],
        minHeight: tokens.height.control,
      },
      lg: {
        textStyle: "lead",
        padding: tokens.spacing[4],
        minHeight: tokens.height.control_lg,
        nest: {
          "textarea&": { minHeight: add(tokens.spacing[16], tokens.spacing[4]) },
        },
      },
    },
    bare: {
      true: {
        backgroundColor: "transparent",
        borderWidth: 0,
        borderColor: "transparent",
        borderRadius: tokens.radius.none,
        boxShadow: "none",
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
        padding: tokens.spacing[0],
        minHeight: 0,
        width: "auto",
        height: "auto",
        cursor: "pointer",
        color: "inherit",
        fontWeight: "normal",
        letterSpacing: "normal",
        textTransform: "none",
        nest: {
          "textarea&": { minHeight: 0 },
          "input&:focus, textarea&:focus, select&:focus": {
            outlineWidth: tokens.focus.width,
            outlineStyle: "solid",
            outlineColor: "transparent",
          },
        },
      },
    },
  },
  states: {
    disabled: {
      backgroundColor: tokens.color.disabled,
      color: tokens.color.on_disabled,
      borderColor: tokens.color.on_disabled,
      cursor: "not-allowed",
    },
    focusVisible: {
      borderColor: tokens.color.focus_ring,
      outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
      outlineOffset: tokens.focus.offset,
    },
  },
});
