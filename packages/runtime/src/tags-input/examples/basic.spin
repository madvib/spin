<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field, hide } from "@spinjs/runtime/primitives";
import { tags } from "@spinjs/runtime/tags-input";
import { cx, outset, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";

const t = tags({
 defaultValue: '["TypeScript","React","CSS"]',
 placeholder: "Add a skill…",
});
</script>
<div {...t.Root({ base: ui({ width: "full", maxWidth: tokens.spacing[64] }) })}>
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
    base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingBlock: tokens.spacing[0], paddingLeft: tokens.spacing[2], paddingRight: tokens.spacing[0], textStyle: "caption", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    highlighted: ui({ borderColor: tokens.color.primary, color: tokens.color.primary }),
   })}>
    <span {...t.ItemPreview(row, { base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
     <span {...t.ItemText(row, { base: ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.value}</span>
     <button {...t.ItemDeleteTrigger(row, {
      base: cx(button({ tone: "ghost", size: "icon" }), ui({ width: tokens.spacing[6], height: tokens.spacing[6], minWidth: 0, minHeight: 0, flexShrink: 0, padding: 0 })),
      highlighted: ui({ color: tokens.color.primary }),
     })}><span class={icon("close")} aria-hidden="true"></span></button>
    </span>
    <input {...t.ItemInput(row, { base: `${field({ bare: "true" })} ${ui({ width: tokens.spacing[20], borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[1], paddingBlock: tokens.spacing[0], textStyle: "caption" })}` })}>
   </span>
  </template>
  <input {...t.Input({
   base: `${field({ bare: "true" })} ${ui({ minWidth: tokens.spacing[12], flex: 1, backgroundColor: "transparent", paddingBlock: tokens.spacing[1], textStyle: "caption", outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: "transparent" })}`,
  })}>
  <button aria-label="Clear tags" {...t.ClearTrigger({ base: cx(button({ tone: "ghost", size: "icon" }), ui({ width: tokens.spacing[6], height: tokens.spacing[6], minWidth: 0, minHeight: 0, flexShrink: 0, padding: 0 })) })}><span class={icon("close")} aria-hidden="true"></span></button>
 </div>
 <input {...t.HiddenInput()} />
 <div {...t.LiveRegion({ base: hide() })}></div>
</div>
