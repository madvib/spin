<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { min, neg, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { popover } from "@spinjs/runtime/popover";

const ctl = popover();
</script>

<button
  aria-label="Sarah Chen's profile"
  {...ctl.Trigger({ base: `${button({ tone: "bare" })} ${ui({ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.full, fontWeight: 500, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}` })}
>
  <span
    class={ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}
    aria-hidden="true">SC</span>
  <span
    class={ui({ position: "absolute", bottom: 0, right: 0, height: tokens.spacing[3], width: tokens.spacing[3], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.semantic.success })}
    aria-hidden="true"></span>
</button>

<popover {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg, maxWidth: min(rem(18), sub(vw(100), rem(2))) }) })}>
  <div class={ui({ borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[3] })}>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
      <span
        class={ui({ position: "relative", display: "grid", height: tokens.spacing[10], width: tokens.spacing[10], flexShrink: 0, placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}
        aria-hidden="true">SC<span class={ui({ position: "absolute", bottom: neg(tokens.spacing[1]), right: neg(tokens.spacing[1]), height: tokens.spacing[3], width: tokens.spacing[3], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.semantic.success })}></span></span>
      <div class={ui({ minWidth: 0, flex: 1 })}>
        <strong class={ui({ textStyle: "lead", fontWeight: tokens.font.weight.semibold })}>Sarah Chen</strong>
        <p class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Product Designer</p>
      </div>
      <button
        aria-label="Close Sarah Chen's profile"
        {...ctl.Close({ base: `${button({ tone: "ghost", size: "icon" })} ${ui({ flexShrink: 0 })}` })}><span class={icon("close")} aria-hidden="true"></span></button>
    </div>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2], padding: tokens.spacing[3], textStyle: "body", color: tokens.color.text_muted })}>
    <p
      class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("mail", { size: "sm" })} ${ui({ flexShrink: 1, fontSize: rem(0.875) })}`} aria-hidden="true"></span>sarah.chen@example.com</p>
    <p
      class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("map-pin", { size: "sm" })} ${ui({ flexShrink: 1, fontSize: rem(0.875) })}`} aria-hidden="true"></span>San Francisco, CA</p>
  </div>
  <div class={ui({ display: "flex", gap: tokens.spacing[2], borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[3] })}>
    <button
      class={`${button({ size: "sm" })} ${ui({ flex: 1 })}`}>Message</button>
    <button
      class={`${button({ tone: "secondary", size: "sm" })} ${ui({ flex: 1 })}`}>View Profile</button>
  </div>
</popover>
