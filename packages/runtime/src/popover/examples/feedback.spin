<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { popover } from "@spinjs/runtime/popover";

const ctl = popover();
</script>

<button {...ctl.Trigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}` })}>
  <span class={`${icon("message-square", { size: "sm" })} ${ui({ flexShrink: 1 })}`} aria-hidden="true"></span>
  Feedback
</button>

<popover {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: min(rem(20), sub(vw(100), rem(2))) }) })}>
  <p class={ui({ textStyle: "body-emphasized" })}>Send us feedback</p>
  <p class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Tell us what you think.</p>
</popover>
