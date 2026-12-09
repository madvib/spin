<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { hoverCard } from "../hover-card.controller-def.ts";

const ctl = hoverCard();
</script>

<div {...ctl.Root({ base: ui({ display: "inline-block" }) })}>
  <span {...ctl.Trigger({ base: ui({ display: "inline-flex", cursor: "pointer", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } }) })}>
    <span
      class={ui({ display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}
      aria-hidden="true">JD</span>
    <span class={ui({ textStyle: "label" })}>@johndoe</span>
  </span>

  <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(20), width: "full", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6], boxShadow: tokens.shadow.lg, maxWidth: rem(20) }) })}>
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
      <div class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[3] })}>
        <span
          class={ui({ display: "grid", height: tokens.spacing[12], width: tokens.spacing[12], flexShrink: 0, placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "lead", color: tokens.color.on_primary })}
          aria-hidden="true">JD</span>
        <div class={ui({ minWidth: 0, flex: 1 })}>
          <h3 class={ui({ fontFamily: tokens.element.h3.type.family, fontSize: tokens.element.h3.type.size, fontWeight: tokens.element.h3.type.weight, letterSpacing: tokens.element.h3.type.tracking, lineHeight: tokens.element.h3.type.leading })}>John Doe</h3>
          <p class={ui({ color: tokens.color.text_muted })}>@johndoe</p>
        </div>
        <button class={button({ size: "sm" })}>Follow</button>
      </div>
      <p class={ui({ color: tokens.color.text_muted })}>Frontend developer passionate about creating beautiful and accessible user interfaces.</p>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] })}>
        <p
          class={ui({ color: tokens.color.text_muted })}><span class={ui({ textStyle: "caption-emphasized" })}>2.1k</span> followers</p>
        <p
          class={ui({ color: tokens.color.text_muted })}><span class={ui({ textStyle: "caption-emphasized" })}>180</span> following</p>
      </div>
    </div>
  </div>
</div>
