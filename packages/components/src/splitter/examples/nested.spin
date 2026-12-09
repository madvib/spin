<script lang="ts">
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { splitter } from "../splitter.presentation.ts";

const outer = splitter({
 panels: '[{"id":"nav"},{"id":"middle"},{"id":"inspector"}]',
 size: "[25, 50, 25]",
});
const inner = splitter({
 panels: '[{"id":"top"},{"id":"bottom"}]',
 size: "[50, 50]",
 orientation: "vertical",
});
</script>

<div class={ui({ height: tokens.spacing[60], width: "full" })}>
 <div {...outer.Root({ base: ui({ gap: tokens.spacing[2] }) })}>
  <template for={outer.getItems()} as={row} key={row.id}>
   <div {...outer.Item(row, {
     base: ui({ minHeight: 0, minWidth: 0, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    handle: ui({ display: "grid", flexShrink: 0, placeItems: "center", borderColor: "transparent", backgroundColor: "transparent", states: { hover: { backgroundColor: tokens.color.surface_sunken }, focus: { backgroundColor: tokens.color.surface_sunken } } }),
    handleHorizontal: ui({ width: tokens.spacing[2], cursor: "col-resize" }),
    handleVertical: ui({ height: tokens.spacing[2], cursor: "row-resize" }),
   })}>
    <span
      show={row.id !== "middle"}
     {...outer.ItemLabel(row, { base: ui({ display: "block", padding: tokens.spacing[2], textStyle: "caption", color: tokens.color.text_muted }), handle: ui({ display: "none" }) })}
    >{row.id}</span>
    <span {...outer.ItemIndicator(row, {
      base: ui({ display: "none", borderRadius: tokens.radius.full, backgroundColor: tokens.color.border_strong, transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
     handle: ui({ display: "block" }),
      horizontal: ui({ height: tokens.spacing[8], width: tokens.spacing[1] }),
      vertical: ui({ height: tokens.spacing[1], width: tokens.spacing[8] }),
    })}></span>
    <div
      {...inner.Root({ base: ui({ height: "full", width: "full", gap: tokens.spacing[2] }) })}
      show={row.id === "middle"}
    >
     <template for={inner.getItems()} as={cell} key={cell.id}>
      <div {...inner.Item(cell, {
        base: ui({ minHeight: 0, minWidth: 0, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
       handle: ui({ display: "grid", flexShrink: 0, placeItems: "center", borderColor: "transparent", backgroundColor: "transparent", states: { hover: { backgroundColor: tokens.color.surface_sunken }, focus: { backgroundColor: tokens.color.surface_sunken } } }),
       handleHorizontal: ui({ width: tokens.spacing[2], cursor: "col-resize" }),
       handleVertical: ui({ height: tokens.spacing[2], cursor: "row-resize" }),
      })}>
      <span {...inner.ItemLabel(cell, { base: ui({ display: "block", padding: tokens.spacing[2], textStyle: "caption", color: tokens.color.text_muted }), handle: ui({ display: "none" }) })}>{cell.id}</span>
       <span {...inner.ItemIndicator(cell, {
         base: ui({ display: "none", borderRadius: tokens.radius.full, backgroundColor: tokens.color.border_strong, transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        handle: ui({ display: "block" }),
        horizontal: ui({ height: tokens.spacing[8], width: tokens.spacing[1] }),
         vertical: ui({ height: tokens.spacing[1], width: tokens.spacing[8] }),
       })}></span>
      </div>
     </template>
    </div>
   </div>
  </template>
 </div>
</div>
