import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, blur, min, mul, rem, scale, sub, translateY, vh, vw } from "@spinjs/spinnaret/runtime";

// Migrated from the dialog elements: dialog as an atomic class API.
// Selections match by class; tags appear only in nested refinements.
export const dialog = definePrimitive("dialog", {
  base: {
      position: "relative",
      margin: "auto",
      padding: tokens.spacing[4],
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
      // NOTE(scale): no card.width token in the theme (tokens.card carries padding only); 32rem is main's base --card-width, which no language overrides.
      width: min(rem(32), sub(vw(100), tokens.spacing[8])),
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
