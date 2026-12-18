<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tooltip } from "@spinjs/spin/machines";

const t = tooltip();
const chip = ui({
  textStyle: "caption",
  backgroundColor: tokens.color.surface_raised,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.sm,
  paddingBlock: tokens.spacing[1],
  paddingInline: tokens.spacing[2],
  overflow: "hidden",
  color: tokens.color.text,
  width: "max-content",
});
</script>

<button {...t.Trigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}` })}>
  <span class={`${icon("activity", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>
  System Status
</button>

<tooltip {...t.Content({ base: `${chip} ${ui({ position: "fixed", margin: 0, maxWidth: min(rem(16), sub(vw(100), rem(2))) })}` })}>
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
