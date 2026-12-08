import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, div, mul, pct, side, text } from "@spinjs/spinnaret/runtime";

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
      "& > details:last-child": {
        marginBlockEnd: tokens.spacing[3]
      },
      "&::details-content": {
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
      "&[open]::details-content": {
        opacity: 1, blockSize: "auto"
      },
      "summary": {
        display: "flex",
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
              color: tokens.color.text
      },
      "summary:hover": {
        backgroundColor: tokens.color.surface_sunken
      },
      "&[open] > summary": {
        borderEndEndRadius: 0, borderEndStartRadius: 0
      },
      "summary::-webkit-details-marker": {
        display: "none"
      },
      "summary:focus-visible": {
        outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
              outlineOffset: tokens.focus.offset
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
              transitionProperty: ["rotate", "border-color"]
      },
      "summary:hover::after": {
        borderColor: tokens.color.text
      },
      "&[open] > summary::after": {
        rotate: 45
      }
    }
    },
});
