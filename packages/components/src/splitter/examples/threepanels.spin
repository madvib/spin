<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { splitter } from "../splitter.presentation.ts";

const s = splitter({
 panels:
  '[{"id":"explorer","minSize":15},{"id":"editor","minSize":30},{"id":"inspector","minSize":15}]',
 size: "[25, 50, 25]",
});
</script>

<div class={ui({ height: tokens.spacing[60], width: "full" })}>
 <div {...s.Root({ base: ui({ gap: tokens.spacing[2] }) })}>
  <template for={s.getItems()} as={row} key={row.id}>
   <div {...s.Item(row, {
     base: ui({ minHeight: 0, minWidth: 0, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
     handle: "grid shrink-0 place-items-center border-transparent bg-transparent hover:bg-surface-sunken focus:bg-surface-sunken",
     handleHorizontal: "w-2 cursor-col-resize",
     handleVertical: "h-2 cursor-row-resize",
   })}>
    <span {...s.ItemLabel(row, { base: ui({ display: "block", padding: tokens.spacing[3], textStyle: "caption-emphasized", color: tokens.color.text_muted }), handle: "hidden" })}>{row.id}</span>
    <span {...s.ItemIndicator(row, {
      base: ui({ display: "none", borderRadius: tokens.radius.full, backgroundColor: tokens.color.border_strong, transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      handle: "block",
      horizontal: ui({ height: tokens.spacing[8], width: tokens.spacing[1] }),
      vertical: ui({ height: tokens.spacing[1], width: tokens.spacing[8] }),
    })}></span>
   </div>
  </template>
 </div>
</div>
