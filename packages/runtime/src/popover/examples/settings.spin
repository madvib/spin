<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, hide, label, switchInput } from "@spinjs/runtime/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { popover } from "@spinjs/runtime/popover";

const ctl = popover();
</script>

<button {...ctl.Trigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}` })}>
  <span class={`${icon("settings", { size: "sm" })} ${ui({ flexShrink: 1 })}`} aria-hidden="true"></span>
  <span class={hide()}>Settings</span>
</button>

<popover {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg, width: min(tokens.spacing[64], sub(vw(100), rem(2))) }) })}>
  <div class={ui({ borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[3] })}>
    <p class={ui({ textStyle: "body-emphasized" })}>Settings</p>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], padding: tokens.spacing[2] })}>
    <label
      class={`${label()} ${ui({ display: "flex", cursor: "pointer", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], states: { hover: { backgroundColor: tokens.color.surface } } })}`}>
      <span
        class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "body" })}><span class={`${icon("moon", { size: "sm" })} ${ui({ color: tokens.color.text_muted, flexShrink: 1, fontSize: rem(0.875) })}`} aria-hidden="true"></span>Dark Mode</span>
      <input type="checkbox" role="switch" data-setting="dark" class={switchInput({})} />
    </label>
    <label
      class={`${label()} ${ui({ display: "flex", cursor: "pointer", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], states: { hover: { backgroundColor: tokens.color.surface } } })}`}>
      <span
        class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "body" })}><span class={`${icon("bell", { size: "sm" })} ${ui({ color: tokens.color.text_muted, flexShrink: 1, fontSize: rem(0.875) })}`} aria-hidden="true"></span>Notifications</span>
      <input type="checkbox" role="switch" checked
        data-setting="notifications" class={switchInput({})} />
    </label>
    <label
      class={`${label()} ${ui({ display: "flex", cursor: "pointer", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], states: { hover: { backgroundColor: tokens.color.surface } } })}`}>
      <span
        class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "body" })}><span class={`${icon("shield", { size: "sm" })} ${ui({ color: tokens.color.text_muted, flexShrink: 1, fontSize: rem(0.875) })}`} aria-hidden="true"></span>Two-Factor Auth</span>
      <input type="checkbox" role="switch" checked data-setting="twofactor" class={switchInput({})} />
    </label>
  </div>
</popover>
