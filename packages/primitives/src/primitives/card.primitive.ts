import { tokens } from "@spinjs/theme/tokens";
import { blur, defineSlotPrimitive, neg, pct, rem } from "@spinjs/spinnaret/runtime";

// Migrated from the card sheet. Eight slots; widths and treatments select
// on root. Figure first/last-child adjustments live in proseElements.
export const card = defineSlotPrimitive("card", {
  slots: {
    root: {
      base: {
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
        borderRadius: tokens.radius.surface,
        boxShadow: tokens.shadow.surface,
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        padding: tokens.card.padding,
        backdropFilter: blur(tokens.surface.blur),
        WebkitBackdropFilter: blur(tokens.surface.blur),
      },
      variants: {
        width: {
          // NOTE(tokens): no card.width* tokens in the theme yet; values are
          // main's base card.width-narrow/width/width-wide (24/32/48rem),
          // which no language overrides.
          narrow: { width: pct(100), maxWidth: rem(24) },
          default: { width: pct(100), maxWidth: rem(32) },
          wide: { width: pct(100), maxWidth: rem(48) },
        },
        interactive: {
          true: {
            transitionProperty: "colors",
            transitionDuration: tokens.motion.duration.fast,
            transitionTimingFunction: tokens.motion.easing.standard,
          },
        },
        ghost: {
          true: {
            boxShadow: "none",
            backgroundColor: "transparent",
            borderStyle: "none",
            backdropFilter: "none",
            WebkitBackdropFilter: "none",
          },
        },
      },
      compoundVariants: [
        {
          when: { interactive: "true" },
          state: "hover",
          apply: { borderColor: tokens.color.border_strong },
        },
        {
          when: { interactive: "true" },
          state: "focusWithin",
          apply: { borderColor: tokens.color.border_strong },
        },
      ],
    },
    header: {
      base: {
        display: "grid",
        alignItems: "start",
        gap: tokens.spacing[4],
        rowGap: tokens.spacing[1],
        gridTemplateColumns: [1, "auto"],
      },
    },
    title: {
      base: { textStyle: "title", minWidth: 0, color: tokens.color.text, gridColumn: 1 },
    },
    description: {
      base: { textStyle: "label", color: tokens.color.text_muted, minWidth: 0, gridColumn: 1 },
    },
    action: {
      base: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: tokens.spacing[4],
        gridColumn: 2,
        gridRow: 1,
      },
    },
    content: {
      base: { display: "block" },
    },
    footer: {
      base: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[4] },
    },
    figure: {
      base: {
        display: "block",
        overflow: "hidden",
        borderStartStartRadius: tokens.radius.md,
        borderEndStartRadius: tokens.radius.md,
        marginInline: neg(tokens.card.padding),
        nest: {
          "&:first-child": { marginBlockStart: neg(tokens.card.padding) },
          "&:last-child": { marginBlockEnd: neg(tokens.card.padding) },
        },
      },
    },
  },
});
