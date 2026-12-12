<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
const chip = ui({ textStyle: "caption", backgroundColor: tokens.color.surface_raised, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, paddingBlock: tokens.spacing[1], paddingInline: tokens.spacing[2], overflow: "hidden", color: tokens.color.text, width: "max-content" });
</script>

<div class={ui({ width: "full", display: "flex", flexDirection: "column", gap: tokens.spacing[8], padding: tokens.spacing[6] })}>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
    <strong>Select Position</strong>
    <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })} data-positions>
      <button class={button({ tone: "secondary", size: "sm" })} data-placement-choice="top">Top</button>
      <button class={button({ tone: "secondary", size: "sm" })} data-placement-choice="bottom">Bottom</button>
      <button class={button({ tone: "secondary", size: "sm" })} data-placement-choice="left">Left</button>
      <button class={button({ tone: "secondary", size: "sm" })} data-placement-choice="right">Right</button>
    </div>
  </div>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "center", paddingBlock: tokens.spacing[12] })}>
    <span {...ctl.Trigger({ base: `${button({ tone: "bare" })} ${ui({ cursor: "pointer", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}` })}>Hover for bottom placement</span>

    <tooltip {...ctl.Content({ base: `${chip} ${ui({ position: "fixed", margin: 0, maxWidth: min(rem(16), sub(vw(100), rem(2))) })}` })}>
      bottom
    </tooltip>
  </div>
</div>
