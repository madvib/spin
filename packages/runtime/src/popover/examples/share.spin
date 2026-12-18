<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { popover } from "@spinjs/spin/machines";

const p = popover();
</script>

<button {...p.Trigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}` })}>
  <span class={`${icon("share", { size: "sm" })} ${ui({ flexShrink: 1 })}`} aria-hidden="true"></span>
  Share
</button>

<popover {...p.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: min(rem(20), sub(vw(100), rem(2))) }) })}>
  <p class={ui({ textStyle: "body-emphasized" })}>Share this page</p>
  <p
    class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Copy the link below to send it to a friend.</p>
</popover>
