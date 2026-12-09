<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { hoverCard } from "../hover-card.controller-def.ts";

const ctl = hoverCard();
</script>

<div class={ui({ width: "full", display: "flex", flexDirection: "column", gap: tokens.spacing[8], padding: tokens.spacing[6] })}>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
    <strong>Select Position</strong>
    <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })} data-positions>
      <button class={button({ tone: "secondary", size: "sm" })} data-placement-choice="top">Top</button>
      <button class={button({ tone: "secondary", size: "sm" })} data-placement-choice="bottom">Bottom</button>
    </div>
  </div>
  <div {...ctl.Root({ base: ui({ display: "flex", alignItems: "center", justifyContent: "center", paddingBlock: tokens.spacing[12] }) })}>
    <span {...ctl.Trigger({ base: ui({ cursor: "pointer", borderRadius: tokens.radius.lg, backgroundColor: tokens.color.primary, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "body", color: tokens.color.on_primary }) })}>Hover for bottom positioning</span>

    <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: rem(20) }) })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <strong>Custom Positioning</strong>
        <p
          class={ui({ color: tokens.color.text_muted })}>The card prefers the bottom side and flips when the viewport vetoes it.</p>
      </div>
    </div>
  </div>
</div>
