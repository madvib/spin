<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { popover } from "../popover.controller-def.ts";

const ctl = popover();
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary", size: "sm" }) })}>Open popover</button>

<popover {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: min(rem(20), sub(vw(100), rem(2))) }) })}>
  <p class={ui({ textStyle: "body-emphasized" })}>Share this page</p>
  <p
    class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Copy the link below to send it to a friend.</p>
</popover>
