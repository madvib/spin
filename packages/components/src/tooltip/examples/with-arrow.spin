<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { neg, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary", size: "sm" }) })}>Hover me</button>

<tooltip {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(16) }) })}>
  <span aria-hidden="true" class={ui({ position: "absolute", top: neg(tokens.spacing[1]), left: "1/2", height: tokens.spacing[2], width: tokens.spacing[2], rotate: 45, borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, borderRightWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, borderLeftWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised })}></span>
  A hint with a pointing arrow.
</tooltip>
