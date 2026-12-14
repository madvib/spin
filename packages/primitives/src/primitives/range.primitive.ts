import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, insetShadow, linearGradient, pct, side, v } from "@spinjs/spinnaret/runtime";

// Selections match by class; tags appear only in nested refinements.
const thumb = {
  width: tokens.spacing[5],
  height: tokens.spacing[5],
  backgroundColor: tokens.color.surface_raised,
  border: side(tokens.border.width, "solid", tokens.color.primary),
  cursor: "pointer",
  transitionProperty: "colors",
  transitionDuration: tokens.motion.duration.fast,
  transitionTimingFunction: tokens.motion.easing.standard,
  borderRadius: tokens.radius.full,
  boxShadow: tokens.shadow.control,
};
const smThumb = { width: tokens.spacing[4], height: tokens.spacing[4] };
const mdThumb = { width: tokens.spacing[5], height: tokens.spacing[5] };
const lgThumb = { width: tokens.spacing[6], height: tokens.spacing[6] };
const disabledThumb = {
  backgroundColor: tokens.color.disabled,
  borderColor: tokens.color.on_disabled,
  cursor: "not-allowed",
  boxShadow: "none",
};
const activeThumb = { backgroundColor: tokens.color.primary };

const progress = v("--range-progress", pct(0));
export const range = definePrimitive("range", {
  base: {
    width: "full",
    backgroundColor: tokens.color.surface_sunken,
    cursor: "pointer",
    minHeight: 0,
    height: tokens.spacing[1],
    marginBlock: tokens.spacing[2],
    borderRadius: tokens.radius.full,
    padding: 0,
    border: "none",
    appearance: "none",
    WebkitAppearance: "none",
    MozAppearance: "none",
    boxShadow: insetShadow(0, 0, 0, tokens.border.width, tokens.color.border),
    backgroundImage: linearGradient(
      "to right",
      [tokens.color.primary, 0, progress],
      ["transparent", progress, pct(100)],
    ),
    nest: {
      "&::-webkit-slider-thumb": { ...thumb, WebkitAppearance: "none", appearance: "none" },
      "&::-moz-range-thumb": { ...thumb, MozAppearance: "none", appearance: "none" },
      "&::-moz-range-track": {
        height: tokens.spacing[1],
        borderRadius: tokens.radius.full,
        backgroundColor: tokens.color.surface_sunken,
        boxShadow: insetShadow(0, 0, 0, tokens.border.width, tokens.color.border),
      },
      "&::-moz-range-progress": {
        height: tokens.spacing[1],
        borderRadius: tokens.radius.full,
        backgroundColor: tokens.color.primary,
      },
      "&:is(:disabled, [aria-disabled=\"true\"])::-webkit-slider-thumb": { ...disabledThumb },
      "&:is(:disabled, [aria-disabled=\"true\"])::-moz-range-thumb": { ...disabledThumb },
      "&:not(:disabled):not([aria-disabled=\"true\"])::-webkit-slider-thumb:active": { ...activeThumb },
      "&:not(:disabled):not([aria-disabled=\"true\"])::-moz-range-thumb:active": { ...activeThumb },
    },
  },
  variants: {
    size: {
      sm: {
        height: tokens.spacing[1],
        nest: {
          "&::-webkit-slider-thumb": { ...smThumb },
          "&::-moz-range-thumb": { ...smThumb },
        },
      },
      md: {
        height: tokens.spacing[1],
        nest: {
          "&::-webkit-slider-thumb": { ...mdThumb },
          "&::-moz-range-thumb": { ...mdThumb },
        },
      },
      lg: {
        height: tokens.spacing[2],
        nest: {
          "&::-webkit-slider-thumb": { ...lgThumb },
          "&::-moz-range-thumb": { ...lgThumb },
          "&::-moz-range-track": { height: tokens.spacing[2] },
          "&::-moz-range-progress": { height: tokens.spacing[2] },
        },
      },
    },
  },
  states: {
    focusVisible: {
      outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
      outlineOffset: tokens.focus.offset,
      borderColor: tokens.color.focus_ring,
    },
    disabled: {
      cursor: "not-allowed",
      backgroundColor: tokens.color.disabled,
      color: tokens.color.on_disabled,
      borderColor: tokens.color.on_disabled,
      backgroundImage: "none",
    },
  },
});
