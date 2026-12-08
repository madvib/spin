<script lang="ts">
import { tags } from "../tags.presentation.ts";
import { outset, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const t = tags({
 defaultValue: '["TypeScript","React","CSS"]',
 placeholder: "Add a skill…",
});
</script>
<div {...t.Root({ base: ui({ width: "full" }) })}>
 <label {...t.Label({
  base: ui({ marginBottom: tokens.spacing[1], display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
  disabled: ui({ opacity: 0.5 }),
 })}>Skills</label>
 <div {...t.Control({
  base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
  focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
 })}>
  <template for={t.getTags()} as={row}
   key={row.value + ":" + row.occurrence}>
   <span {...t.Item(row, {
    base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingBlock: tokens.spacing[1], paddingLeft: tokens.spacing[2], paddingRight: tokens.spacing[1], textStyle: "caption", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    highlighted: ui({ borderColor: tokens.color.primary, color: tokens.color.primary }),
   })}>
    <span {...t.ItemPreview(row, { base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
     <span {...t.ItemText(row, { base: ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.value}</span>
     <button {...t.ItemDeleteTrigger(row, {
      base: "button-bare button-ghost button-icon-only button-sm",
      highlighted: ui({ color: tokens.color.primary }),
     })}><span class={`i-lucide-x ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    </span>
    <input {...t.ItemInput(row, { base: `field-bare ${ui({ width: tokens.spacing[20], borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[1], paddingBlock: tokens.spacing[1] })}` })}>
   </span>
  </template>
  <input {...t.Input({
   base: `button-bare ${ui({ minWidth: tokens.spacing[16], flex: 1, backgroundColor: "transparent", paddingBlock: tokens.spacing[1], outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: "transparent" })}`,
  })}>
  <button aria-label="Clear tags" {...t.ClearTrigger({ base: "button-ghost button-icon-only button-sm" })}><span class={`i-lucide-x ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
 </div>
 <input {...t.HiddenInput()} />
 <div {...t.LiveRegion({ base: "visually-hidden" })}></div>
</div>
