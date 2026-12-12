import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, div, mul, pct, side, text } from "@spinjs/spinnaret/runtime";

// Migrated from the details elements: details as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const details = definePrimitive("details", {
  base: {
      backgroundColor: tokens.color.surface_raised,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border,
      borderRadius: tokens.radius.surface,
      interpolateSize: "allow-keywords",
      inlineSize: pct(100),
      minInlineSize: 0,
      nest: {
      "& > :not(summary):not(details)": {
        marginInline: tokens.spacing[3],
              paddingBlockEnd: tokens.spacing[3],
              minInlineSize: 0,
              overflowWrap: "anywhere"
      },
      "& > details": {
        inlineSize: "auto",
              marginInline: tokens.spacing[3],
              marginBlockEnd: tokens.spacing[2]
      },
    },
    inner: {
      base: {
        overflow: "hidden",
              opacity: 0,
              blockSize: 0,
              transition: [
                {
                  property: "blockSize",
                  duration: tokens.motion.duration.slow,
                  easing: tokens.motion.easing.standard,
                },
                {
                  property: "opacity",
                  duration: tokens.motion.duration.base,
                  easing: tokens.motion.easing.standard,
                },
                {
                  property: "content-visibility",
                  duration: tokens.motion.duration.slow,
                  easing: "allow-discrete",
                },
              ]
      },
    },
  },
});
