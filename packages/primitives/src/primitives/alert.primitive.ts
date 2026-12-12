import { tokens } from "@spinjs/theme/tokens";
import { defineSlotPrimitive, mix, v } from "@spinjs/spinnaret/runtime";

// Tones set --alert-tone; title and icon read it, description inherits the
// root ink. Solid tints the surface and border toward the tone, muted is
// the paler wash, filled is the solid tone with its on-tone ink (the
// filled compounds re-point --alert-tone at the on-tone color).
export const alert = defineSlotPrimitive("alert", {
  defaultVariants: { tone: "neutral", style: "solid" },
  slots: {
    root: {
      base: {
        display: "flex",
        alignItems: "start",
        gap: tokens.spacing[3],
        borderRadius: tokens.radius.surface,
        backgroundColor: tokens.color.surface_raised,
        paddingBlock: tokens.spacing[3],
        paddingInline: tokens.spacing[4],
        color: tokens.color.text,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        nest: {
          "& .alert-description": { color: "inherit" },
        },
      },
      variants: {
        tone: {
          accent: { vars: { "--alert-tone": tokens.color.accent } },
          success: { vars: { "--alert-tone": tokens.color.semantic.success } },
          warning: { vars: { "--alert-tone": tokens.color.semantic.warning } },
          danger: { vars: { "--alert-tone": tokens.color.semantic.error } },
          primary: { vars: { "--alert-tone": tokens.color.primary } },
          secondary: { vars: { "--alert-tone": tokens.color.secondary } },
          neutral: { vars: { "--alert-tone": tokens.color.text_muted } },
        },
        style: {
          solid: {},
          muted: {},
          filled: {},
          outline: {},
        },
      },
      compoundVariants: [
        {
          when: { tone: "accent", style: "solid" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 88),
            borderColor: mix(tokens.color.surface_raised, tokens.color.accent, 70),
          },
        },
        {
          when: { tone: "success", style: "solid" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 88),
            borderColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 70),
          },
        },
        {
          when: { tone: "warning", style: "solid" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 88),
            borderColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 70),
          },
        },
        {
          when: { tone: "danger", style: "solid" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 88),
            borderColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 70),
          },
        },
        {
          when: { tone: "primary", style: "solid" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 88),
            borderColor: mix(tokens.color.surface_raised, tokens.color.primary, 70),
          },
        },
        {
          when: { tone: "secondary", style: "solid" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 88),
            borderColor: mix(tokens.color.surface_raised, tokens.color.secondary, 70),
          },
        },
        {
          when: { tone: "accent", style: "muted" },
          apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 95) },
        },
        {
          when: { tone: "success", style: "muted" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 95),
          },
        },
        {
          when: { tone: "warning", style: "muted" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 95),
          },
        },
        {
          when: { tone: "danger", style: "muted" },
          apply: {
            backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 95),
          },
        },
        {
          when: { tone: "primary", style: "muted" },
          apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 95) },
        },
        {
          when: { tone: "secondary", style: "muted" },
          apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 95) },
        },
        {
          when: { tone: "neutral", style: "muted" },
          apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.border, 95) },
        },
        {
          when: { tone: "accent", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.on_accent },
            backgroundColor: tokens.color.accent,
            color: tokens.color.on_accent,
            borderColor: tokens.color.accent,
          },
        },
        {
          when: { tone: "success", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.on_semantic_success },
            backgroundColor: tokens.color.semantic.success,
            color: tokens.color.on_semantic_success,
            borderColor: tokens.color.semantic.success,
          },
        },
        {
          when: { tone: "warning", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.on_semantic_warning },
            backgroundColor: tokens.color.semantic.warning,
            color: tokens.color.on_semantic_warning,
            borderColor: tokens.color.semantic.warning,
          },
        },
        {
          when: { tone: "danger", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.on_semantic_error },
            backgroundColor: tokens.color.semantic.error,
            color: tokens.color.on_semantic_error,
            borderColor: tokens.color.semantic.error,
          },
        },
        {
          when: { tone: "primary", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.on_primary },
            backgroundColor: tokens.color.primary,
            color: tokens.color.on_primary,
            borderColor: tokens.color.primary,
          },
        },
        {
          when: { tone: "secondary", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.on_secondary },
            backgroundColor: tokens.color.secondary,
            color: tokens.color.on_secondary,
            borderColor: tokens.color.secondary,
          },
        },
        {
          when: { tone: "neutral", style: "filled" },
          apply: {
            vars: { "--alert-tone": tokens.color.surface_raised },
            backgroundColor: tokens.color.text_muted,
            color: tokens.color.surface_raised,
            borderColor: tokens.color.text_muted,
          },
        },
        {
          when: { tone: "accent", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.accent },
        },
        {
          when: { tone: "success", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.semantic.success },
        },
        {
          when: { tone: "warning", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.semantic.warning },
        },
        {
          when: { tone: "danger", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.semantic.error },
        },
        {
          when: { tone: "primary", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.primary },
        },
        {
          when: { tone: "secondary", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.secondary },
        },
        {
          when: { tone: "neutral", style: "outline" },
          apply: { backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.border },
        },
      ],
    },
    icon: {
      base: {
        display: "flex",
        flexShrink: 0,
        color: v("--alert-tone", tokens.color.text_muted),
        nest: {
          "& > svg, & > img": {
            width: tokens.spacing[5],
            height: tokens.spacing[5],
          },
        },
      },
    },
    body: {
      base: {
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[1],
        minWidth: 0,
        flex: 1,
      },
    },
    title: {
      base: {
        textStyle: "label",
        color: mix(v("--alert-tone", tokens.color.text), "currentColor", 72),
        minWidth: 0,
      },
    },
    description: {
      base: {
        textStyle: "body-sm",
        minWidth: 0,
      },
    },
    action: {
      base: {
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
        marginInlineStart: "auto",
      },
    },
  },
});
