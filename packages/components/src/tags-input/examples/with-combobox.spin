<script lang="ts">
import { icon } from "spin/icons";
import { button, field } from "@spinjs/components/primitives";
import { tags } from "../tags.presentation.ts";
import { combobox } from "../../combobox/combobox.presentation.ts";
import { outset, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";

const t = tags({});
const c = combobox({items: [{"value":"react","label":"React"},{"value":"solid","label":"Solid"},{"value":"svelte","label":"Svelte"},{"value":"vue","label":"Vue"}]});
</script>
<div class={ui({ width: "full" })}>
 <label {...t.Label({ base: ui({ marginBottom: tokens.spacing[1], display: "block" }) })}>Frameworks</label>
 <div {...t.Control({
  base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }),
  focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
 })}>
  <template for={t.getTags()} as={row}
   key={row.value + ":" + row.occurrence}>
   <span {...t.Item(row, {
    base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingBlock: tokens.spacing[1], paddingLeft: tokens.spacing[2], paddingRight: tokens.spacing[1], textStyle: "caption" }),
    highlighted: ui({ borderColor: tokens.color.primary, color: tokens.color.primary }),
   })}>
    <span {...t.ItemPreview(row, { base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
     <span {...t.ItemText(row, { base: ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.value}</span>
     <button {...t.ItemDeleteTrigger(row, {
      base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.sm, color: tokens.color.text_muted })}`,
      highlighted: ui({ color: tokens.color.primary }),
     })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
    </span>
    <input {...t.ItemInput(row, { base: `${field({ bare: true })} ${ui({ width: tokens.spacing[20], borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[1], paddingBlock: tokens.spacing[1] })}` })}>
   </span>
  </template>
  <div {...c.Root({ base: ui({ position: "relative", display: "flex", minWidth: tokens.spacing[16], flex: 1 }) })}>
   <input {...c.Input({ base: `${field({ bare: true })} ${ui({ minWidth: tokens.spacing[16], flex: 1 })}` })}>
   <button aria-hidden="true" tabindex="-1" {...c.ClearTrigger({ base: ui({ display: "none" }) })}></button>
   <div {...c.Positioner({
    base: ui({ position: "absolute", left: 0, top: "100%", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "full", transformOrigin: "top" }),
    closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
   })}>
    <div {...c.Content({ base: ui({ overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg }) })}>
     <div {...c.List({ base: ui({ maxHeight: tokens.spacing[60], overflowY: "auto", padding: tokens.spacing[1] }), empty: ui({ display: "none" }) })}>
      <template for={c.getBlocks()} as={block} key={block.id}>
       <template for={c.getRows(block)} as={brow} key={brow.value}>
        <div {...c.Item(brow, {
         base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body" }),
         highlighted: ui({ backgroundColor: tokens.color.surface }),
        })}
         show={brow.label.toLowerCase().indexOf(c.inputValue.toLowerCase()) !== -1}
        >{brow.label}</div>
       </template>
      </template>
     </div>
    </div>
   </div>
  </div>
  <button aria-label="Clear tags" {...t.ClearTrigger({
   base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[5], width: tokens.spacing[5], flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.sm, color: tokens.color.text_muted })}`,
  })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
 </div>
 <input {...t.HiddenInput()} />
</div>
