<script lang="ts">
import { icon } from "spin/icons";
import { button, tooltip as tooltipPrimitive } from "@spinjs/components/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
</script>

<button {...ctl.Trigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}` })}>
  <span class={`${icon("activity", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>
  System Status
</button>

<tooltip {...ctl.Content({ base: `${tooltipPrimitive({})} ${ui({ position: "fixed", margin: 0, maxWidth: rem(16) })}` })}>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
    <div>
      <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Status</div>
      <div class={ui({ textStyle: "caption-emphasized" })}>Operational</div>
    </div>
    <div>
      <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Uptime</div>
      <div class={ui({ textStyle: "caption-emphasized" })}>99.9%</div>
    </div>
    <div>
      <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Deploy</div>
      <div class={ui({ textStyle: "caption-emphasized" })}>2h ago</div>
    </div>
    <div>
      <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Response</div>
      <div class={ui({ textStyle: "caption-emphasized" })}>145ms</div>
    </div>
  </div>
</tooltip>
