<script lang="ts">
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { hoverCard } from "../hover-card.controller-def.ts";

const ctl = hoverCard();
</script>

<div {...ctl.Root({ base: ui({ display: "inline-block" }) })}>
  <span {...ctl.Trigger({ base: ui({ display: "inline-block", cursor: "pointer", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } }) })}>Hover me</span>

  <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: rem(20) }) })}>
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <strong>Hover Card</strong>
      <p
        class={ui({ color: tokens.color.text_muted })}>This is a basic hover card that appears when you hover over the trigger element.</p>
    </div>
  </div>
</div>
