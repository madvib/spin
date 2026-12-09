<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { popover } from "../popover.controller-def.ts";

const ctl = popover();
</script>

<button {...ctl.Trigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2] })}` })}>
  <span class={`${icon("share", { size: "sm" })} ${ui({ flexShrink: 1 })}`} aria-hidden="true"></span>
  Share
</button>

<popover {...ctl.Content({ base: ui({ margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, positionArea: "bottom span-right", maxWidth: rem(20) }) })}>
  <p>Share this page</p>
  <p
    class={ui({ color: tokens.color.text_muted })}>Copy the link below to send it to a friend.</p>
</popover>
