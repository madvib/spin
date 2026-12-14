<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { neg, rem, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { hoverCard } from "@spinjs/runtime/hover-card";

const ctl = hoverCard();
</script>

<div {...ctl.Root({ base: ui({ display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[8], padding: tokens.spacing[12] }) })}>
  <span {...ctl.Trigger({ base: ui({ display: "inline-flex", cursor: "pointer", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } }) })}>
    <span class={`${icon("info", { size: "sm" })} ${ui({ color: tokens.color.primary })}`} aria-hidden="true"></span>
    <span class={ui({ textStyle: "label" })}>Information</span>
  </span>

  <div {...ctl.Content({ base: ui({ position: "fixed", margin: 0, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, maxWidth: rem(20) }) })}>
    <span aria-hidden="true"
      class={ui({ position: "absolute", top: neg(tokens.spacing[1]), left: tokens.spacing[6], height: tokens.spacing[2], width: tokens.spacing[2], rotate: 45, borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, borderRightWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, borderLeftWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised })}></span>
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <span class={`${icon("info", { size: "sm" })} ${ui({ color: tokens.color.primary })}`}
          aria-hidden="true"></span>
        <strong>Information</strong>
      </div>
      <p
        class={ui({ color: tokens.color.text_muted })}>This is an informational message with an arrow pointing to the trigger element.</p>
    </div>
  </div>
</div>
