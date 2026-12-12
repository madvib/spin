<script lang="ts">
import { icon } from "spin/icons";
import { button, tooltip as tooltipPrimitive } from "@spinjs/components/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
</script>

<button {...ctl.Trigger({ base: `${button({ tone: "bare" })} ${ui({ position: "relative", display: "grid", height: tokens.spacing[36], width: tokens.spacing[64], placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_sunken })}` })}>
  <span class={icon("play", { size: "lg" })} aria-hidden="true"></span>
</button>

<tooltip {...ctl.Content({ base: `${tooltipPrimitive({})} ${ui({ position: "fixed", margin: 0, maxWidth: rem(16) })}` })}>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
    <p>Product Demo</p>
    <p
      class={ui({ color: tokens.color.text_muted })}>Learn platform features in this walkthrough.</p>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "caption", color: tokens.color.text_muted })}>
      <span>4:32</span><span>•</span><span>720p</span><span>•</span><span>2.1M</span>
    </div>
  </div>
</tooltip>
