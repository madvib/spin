import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, blur, min, mul, rem, scale, sub, translateY, vh, vw } from "@spinjs/spinnaret/runtime";

// Dialog as an atomic class API. Root keeps the semantic nest refinements
// (native <dialog><header><h2> markup styles itself); the remaining slots
// mirror those same rules as own classes, card-style, so markup that
// deviates from the native structure (divs carrying
// dialog().header/.title/…) gets the same layout. Every slot insets by
// the root padding alone — no bleed compensations.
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
        // Width is the card.width token (32rem base).
        width: min(tokens.card.width, sub(vw(100), tokens.spacing[8])),
        maxHeight: sub(vh(100), tokens.spacing[16]),
        nest: {
          "&:not(:modal)": {
            margin: tokens.spacing[0], boxShadow: "none", maxHeight: "none"
          },
          "&:modal::backdrop": {
            backgroundColor: tokens.color.scrim,
            opacity: tokens.opacity[100],
            transitionDuration: tokens.motion.duration.fast,
            transitionTimingFunction: tokens.motion.easing.standard,
            transitionProperty: ["opacity"]
          },
          "& > header:first-of-type": {
            display: "flex",
            alignItems: "start",
            gap: tokens.spacing[3],
            marginBottom: tokens.spacing[4]
          },
          "& > header:first-of-type > :is(h1, h2, h3)": {
            textStyle: "subtitle-emphasized",
            color: tokens.color.text,
            margin: tokens.spacing[0],
            minWidth: 0,
            flexGrow: 1
          },
          "& > footer:last-of-type": {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "end",
            gap: tokens.spacing[2],
            marginTop: tokens.spacing[4]
          },
          "&[open]": [
            {
              opacity: tokens.opacity[100],
              transitionDuration: tokens.motion.duration.fast,
              transitionTimingFunction: tokens.motion.easing.standard,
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
              transitionDuration: tokens.motion.duration.fast,
              transitionTimingFunction: tokens.motion.easing.standard,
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
          sm: { width: min(rem(20), sub(vw(100), tokens.spacing[8])) },
          md: { width: min(tokens.card.width, sub(vw(100), tokens.spacing[8])) },
          lg: { width: min(rem(40), sub(vw(100), tokens.spacing[8])) },
        },
      },
    },
    header: {
      base: {
        display: "flex",
        alignItems: "start",
        gap: tokens.spacing[3],
        minWidth: 0,
        marginBottom: tokens.spacing[4]
      },
    },
    title: {
      base: {
        textStyle: "subtitle-emphasized",
        color: tokens.color.text,
        margin: tokens.spacing[0],
        minWidth: 0,
        flexGrow: 1,
      },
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
      base: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "end",
        gap: tokens.spacing[2],
        minWidth: 0,
        marginTop: tokens.spacing[4]
      },
    },
  },
});
