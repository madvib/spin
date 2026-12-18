<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { splitter } from "@spinjs/spin/machines";

const split = splitter({
  panels:
    '[{"id":"explorer","minSize":15},{"id":"editor","minSize":30},{"id":"inspector","minSize":15}]',
  size: "[25, 50, 25]",
});
</script>

<div class={ui({ height: tokens.spacing[60], width: "full" })}>
 <div {...split.Root({ base: ui({ gap: tokens.spacing[2] }) })}>
  <template for={split.getItems()} as={row} key={row.id}>
   <div {...split.Item(row, {
     base: ui({ minHeight: 0, minWidth: 0, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    handle: ui({ display: "grid", flexShrink: 0, placeItems: "center", borderColor: "transparent", backgroundColor: "transparent", states: { hover: { backgroundColor: tokens.color.surface_sunken }, focus: { backgroundColor: tokens.color.surface_sunken } } }),
    handleHorizontal: ui({ width: tokens.spacing[2], cursor: "col-resize" }),
    handleVertical: ui({ height: tokens.spacing[2], cursor: "row-resize" }),
   })}>
   <span {...split.ItemLabel(row, { base: ui({ display: "block", padding: tokens.spacing[3], textStyle: "caption-emphasized", color: tokens.color.text_muted }), handle: ui({ display: "none" }) })}>{row.id}</span>
    <span {...split.ItemIndicator(row, {
      base: ui({ display: "none", borderRadius: tokens.radius.full, backgroundColor: tokens.color.border_strong, transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
     handle: ui({ display: "block" }),
      horizontal: ui({ height: tokens.spacing[8], width: tokens.spacing[1] }),
      vertical: ui({ height: tokens.spacing[1], width: tokens.spacing[8] }),
    })}></span>
   </div>
  </template>
 </div>
</div>
