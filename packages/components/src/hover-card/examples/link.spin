<script lang="ts">
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { hoverCard } from "../hover-card.controller-def.ts";

const ctl = hoverCard();
</script>

<div class={ui({ marginInline: "auto", maxWidth: tokens.breakpoint.md, display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: tokens.spacing[6] })}>
  <p
    class={ui({ color: tokens.color.text_muted })}>Check out this amazing article about <span {...ctl.Root({ base: ui({ display: "inline" }) })}><span {...ctl.Trigger({ base: ui({ cursor: "pointer", color: tokens.color.primary, textDecorationLine: "underline" }) })}>building modern web applications</span><span {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(24), width: "full", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg, maxWidth: rem(24) }) })}><span class={ui({ display: "block", height: rem(8), width: "full", backgroundColor: tokens.color.surface_sunken })} aria-hidden="true"></span><span class={ui({ display: "block", display: "flex", flexDirection: "column", gap: tokens.spacing[2], padding: tokens.spacing[4] })}><span class={ui({ display: "block", display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}><span class={ui({ display: "block", textStyle: "lead" })}>Building Modern Web Applications with React and TypeScript</span><span class={ui({ display: "block", textStyle: "body", color: tokens.color.text_muted })}>Learn how to create scalable and maintainable web applications using the latest tools and best practices.</span></span><span class={ui({ display: "flex", alignItems: "center", justifyContent: "between", textStyle: "caption", color: tokens.color.text_muted })}><span>Dec 15, 2023</span><span>12.4k views</span></span></span></span></span>.</p>
</div>
