<script lang="ts">
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
</script>

<button {...ctl.Trigger({ base: `button-secondary button-sm ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}` })}>
  <span class={`i-lucide-bar-chart-3 ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>
  Analytics
</button>

<tooltip {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(16) }) })}>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
    <div class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>Today</div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[4] })}>
      <span class={ui({ textStyle: "caption" })}>Sales</span>
      <span class={ui({ textStyle: "caption-emphasized" })}>$2.8k</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[4] })}>
      <span class={ui({ textStyle: "caption" })}>Revenue</span>
      <span class={ui({ textStyle: "caption-emphasized" })}>$4.3k</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[4] })}>
      <span class={ui({ textStyle: "caption" })}>Costs</span>
      <span class={ui({ textStyle: "caption-emphasized" })}>$1.6k</span>
    </div>
  </div>
</tooltip>
