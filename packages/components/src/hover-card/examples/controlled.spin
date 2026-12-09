<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { hoverCard } from "../hover-card.controller-def.ts";

const ctl = hoverCard();
</script>

<div class={ui({ width: "full", display: "flex", flexDirection: "column", gap: tokens.spacing[8], padding: tokens.spacing[6] })}>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
    <strong>External Controls</strong>
    <div class={ui({ display: "flex", gap: tokens.spacing[2] })}>
      <button id="hc-show" class={button({ size: "sm" })}>Show Hover Card</button>
      <button id="hc-hide" class={button({ size: "sm" })}>Hide Hover Card</button>
    </div>
    <p
      class={ui({ color: tokens.color.text_muted })}>Current state: <span class={ui({ textStyle: "label" })} id="hc-state">Closed</span></p>
  </div>
  <div {...ctl.Root({ base: ui({ display: "flex", alignItems: "center", justifyContent: "center", paddingBlock: tokens.spacing[12] }) })}>
    <span {...ctl.Trigger({ base: ui({ cursor: "pointer", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } }) })}>Controlled Hover Card</span>

    <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: rem(20) }) })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <strong>Controlled Hover Card</strong>
        <p
          class={ui({ color: tokens.color.text_muted })}>This hover card's open state is controlled externally via the buttons above.</p>
      </div>
    </div>
  </div>
</div>
