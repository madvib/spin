import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, blur, min, mul, rem, scale, sub, translateY, vh, vw } from "@spinjs/spinnaret/runtime";
import type { StyleDecls } from "@spinjs/spinnaret/runtime";

// Root nest rules style native <dialog> structure; slot bases carry the
// same bodies for markup deviating from it.
const headerRow: StyleDecls = {
  display: "flex",
  alignItems: "start",
  gap: tokens.spacing[3],
  marginBottom: tokens.spacing[4],
};
const titleText: StyleDecls = {
  textStyle: "subtitle-emphasized",
  color: tokens.color.text,
  margin: tokens.spacing[0],
  minWidth: 0,
  flexGrow: 1,
};
const footerRow: StyleDecls = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "end",
  gap: tokens.spacing[2],
  marginTop: tokens.spacing[4],
};
const enterTiming: StyleDecls = {
  transitionDuration: tokens.motion.duration.fast,
  transitionTimingFunction: tokens.motion.easing.standard,
};
const viewportGap = sub(vw(100), tokens.spacing[8]);
const cardWidth = min(tokens.card.width, viewportGap);
export const dialog = defineSlotPrimitive("dialog", {
  slots: {
    root: {
      base: {
        position: "relative",
        margin: "auto",
        padding: tokens.card.padding,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        borderRadius: tokens.radius.surface,
        backgroundColor: tokens.color.surface_raised,
        boxShadow: tokens.shadow.lg,
        overflowY: "auto",
        color: tokens.color.text,
        backdropFilter: blur(tokens.surface.blur),
        WebkitBackdropFilter: blur(tokens.surface.blur),
        width: cardWidth,
        maxHeight: sub(vh(100), tokens.spacing[16]),
        nest: {
          "&:not(:modal)": {
            margin: tokens.spacing[0], boxShadow: "none", maxHeight: "none"
          },
          "&:modal::backdrop": {
            backgroundColor: tokens.color.scrim,
            opacity: tokens.opacity[100],
            ...enterTiming,
            transitionProperty: ["opacity"]
          },
          "& > header:first-of-type": { ...headerRow },
          "& > header:first-of-type > :is(h1, h2, h3)": { ...titleText },
          "& > footer:last-of-type": { ...footerRow },
          "&[open]": [
            {
              opacity: tokens.opacity[100],
              ...enterTiming,
              transform: [translateY(0), scale(1)],
              transitionProperty: ["opacity", "transform", "overlay", "display"],
              transitionBehavior: "allow-discrete"
            },
            {
              at: "starting-style",
              opacity: tokens.opacity[0],
              transform: [translateY(mul(tokens.spacing[2], -1)), scale(0.98)]
            }
          ],
          "&[open]::backdrop": [
            {
              ...enterTiming,
              transitionProperty: ["opacity", "overlay", "display"],
              transitionBehavior: "allow-discrete"
            },
            {
              at: "starting-style",
              opacity: tokens.opacity[0]
            }
          ]
        }
      },
      variants: {
        size: {
          sm: { width: min(rem(20), viewportGap) },
          md: { width: cardWidth },
          lg: { width: min(rem(40), viewportGap) },
        },
      },
    },
    header: {
      base: { ...headerRow, minWidth: 0 },
    },
    title: {
      base: { ...titleText },
    },
    description: {
      base: { textStyle: "body-sm", color: tokens.color.text_muted, minWidth: 0 },
    },
    action: {
      base: {
        flexShrink: 0,
      },
    },
    content: {
      base: { display: "block", minWidth: 0 },
    },
    footer: {
      base: { ...footerRow, minWidth: 0 },
    },
  },
});
