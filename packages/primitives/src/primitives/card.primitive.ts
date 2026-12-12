import { tokens } from "@spinjs/theme/tokens";
import { blur, defineSlotPrimitive, flex, neg, pct, rem } from "@spinjs/spinnaret/runtime";

const compactInset = tokens.spacing[3];
const spaciousInset = tokens.spacing[8];
const defaultBleed = neg(tokens.card.padding);
const compactBleed = neg(compactInset);
const spaciousBleed = neg(spaciousInset);
export const card = defineSlotPrimitive("card", {
  defaultVariants: { width: "default" },
  slots: {
    root: {
      base: {
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        gap: tokens.spacing[3],
        borderRadius: tokens.radius.surface,
        boxShadow: tokens.shadow.surface,
        backgroundColor: tokens.color.surface_raised,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        padding: tokens.card.padding,
        backdropFilter: blur(tokens.surface.blur),
        WebkitBackdropFilter: blur(tokens.surface.blur),
        nest: {
          "& > .card-figure": { marginInline: defaultBleed },
          "& > .card-figure:first-child": {
            marginBlockStart: defaultBleed,
            borderStartStartRadius: tokens.radius.surface,
            borderStartEndRadius: tokens.radius.surface,
          },
          "& > .card-figure:last-child": {
            marginBlockEnd: defaultBleed,
            borderEndStartRadius: tokens.radius.surface,
            borderEndEndRadius: tokens.radius.surface,
          },
        },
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
        padding: {
          compact: {
            padding: compactInset,
            nest: {
              "& > .card-figure": { marginInline: compactBleed },
              "& > .card-figure:first-child": { marginBlockStart: compactBleed },
              "& > .card-figure:last-child": { marginBlockEnd: compactBleed },
            },
          },
          spacious: {
            padding: spaciousInset,
            nest: {
              "& > .card-figure": { marginInline: spaciousBleed },
              "& > .card-figure:first-child": { marginBlockStart: spaciousBleed },
              "& > .card-figure:last-child": { marginBlockEnd: spaciousBleed },
            },
          },
        },
        radius: {
          sharp: { borderRadius: tokens.radius.none },
          round: { borderRadius: tokens.radius.lg },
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
        display: "flex",
        flexWrap: "wrap",
        alignItems: "start",
        gap: tokens.spacing[4],
        rowGap: tokens.spacing[2],
        nest: {
          "& > :first-child": { minWidth: 0, flex: flex(1, 1, tokens.spacing[36]) },
        },
      },
    },
    title: {
      base: {
        textStyle: "subtitle-emphasized",
        minWidth: 0,
        color: tokens.color.text,
        overflowWrap: "anywhere",
      },
    },
    description: {
      base: {
        textStyle: "body-sm",
        color: tokens.color.text_muted,
        minWidth: 0,
        width: "full",
        order: "last",
        overflowWrap: "anywhere",
      },
    },
    action: {
      base: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: tokens.spacing[2],
        marginInlineStart: "auto",
        maxWidth: "full",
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
        gap: tokens.spacing[4],
        marginBlockStart: tokens.spacing[2],
      },
      variants: {
        align: {
          end: { justifyContent: "end" },
          between: { justifyContent: "between" },
        },
      },
    },
    figure: {
      base: {
        display: "block",
        overflow: "hidden",
        minWidth: 0,
        nest: {
          "& > svg, & > img": { display: "block", maxWidth: "full", height: "auto" },
        },
      },
    },
  },
});
