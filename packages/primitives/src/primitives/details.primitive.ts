import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, div, mul, pct, side, text } from "@spinjs/spinnaret/runtime";

// Disclosure on the native element: root carries the surface and summary
// styling; content is the animated grid-row wrapper (0fr closed, 1fr
// open) so space is asserted every frame in every engine; inner clips
// and pads. The `open` attribute is the state.
export const details = defineSlotPrimitive("details", {
  slots: {
    root: {
      base: {
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        borderRadius: tokens.radius.surface,
        inlineSize: pct(100),
        minInlineSize: 0,
        nest: {
          "&[open] .details-content": { gridTemplateRows: [1], visibility: "visible" },
          summary: {
            display: "flex",
            textStyle: "label",
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[2],
            padding: tokens.spacing[3],
            borderRadius: tokens.radius.surface,
            cursor: "pointer",
            transitionProperty: "colors",
            transitionDuration: tokens.motion.duration.fast,
            transitionTimingFunction: tokens.motion.easing.standard,
            fontWeight: tokens.font.style.body_emphasized.weight,
            listStyleType: "none",
            color: tokens.color.text,
          },
          "summary:hover": {
            backgroundColor: tokens.color.surface_sunken,
          },
          "&[open] > summary": {
            borderEndEndRadius: 0,
            borderEndStartRadius: 0,
          },
          "summary::-webkit-details-marker": {
            display: "none",
          },
          "summary:focus-visible": {
            outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
            outlineOffset: tokens.focus.offset,
          },
          "summary::after": {
            content: text(""),
            display: "block",
            transitionDuration: tokens.motion.duration.fast,
            transitionTimingFunction: tokens.motion.easing.standard,
            borderColor: tokens.color.text_muted,
            flex: "none",
            marginInlineStart: "auto",
            width: div(mul(tokens.icon.md, 3), 8),
            height: div(mul(tokens.icon.md, 3), 8),
            borderInlineEnd: side(tokens.border.width, "solid"),
            borderBlockEnd: side(tokens.border.width, "solid"),
            rotate: -45,
            transitionProperty: ["rotate", "border-color"],
          },
          "summary:hover::after": {
            borderColor: tokens.color.text,
          },
          "&[open] > summary::after": {
            rotate: 45,
          },
        },
      },
    },
    content: {
      base: {
        display: "grid",
        gridTemplateRows: [0],
        visibility: "hidden",
        transitionProperty: ["grid-template-rows", "visibility"],
        transitionDuration: tokens.motion.duration.slow,
        transitionTimingFunction: tokens.motion.easing.standard,
      },
    },
    inner: {
      base: {
        overflow: "hidden",
        minHeight: 0,
        paddingInline: tokens.spacing[3],
        paddingBlockStart: tokens.spacing[2],
        paddingBlockEnd: tokens.spacing[3],
        overflowWrap: "anywhere",
        nest: {
          "& > details": { marginBlockEnd: tokens.spacing[2] },
          "& > details:last-child": { marginBlockEnd: tokens.spacing[3] },
        },
      },
    },
  },
});
