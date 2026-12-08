<script lang="ts">
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { toast } from "../toast.presentation.ts";

const machine = toast({
 placement: "bottom",
});
</script>
<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[3] })}>
 <button data-fire="" class="button-secondary button-sm">Run toast</button>
 <div {...machine.Group({ base: ui({ pointerEvents: "none", position: "fixed", zIndex: tokens.z_index.toast, display: "flex", width: "full", flexDirection: "column" }) })}>
 <template for={machine.getToasts()} as={row} key={row.id}>
  <div {...machine.Toast(row, {
   base: ui({ pointerEvents: "auto", position: "absolute", maxWidth: rem(38), transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
   bottom: ui({ bottom: 0 }),
   alignCenter: ui({ insetInline: tokens.spacing[4], marginInline: "auto" }),
  })}>
   <div
    class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}>
    <span
     aria-hidden="true"
     data-type={row.type}
     class={ui({ marginTop: tokens.spacing[1], flexShrink: 0, color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}
    ><span class={`i-lucide-circle ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
    <div class={ui({ minWidth: 0, flex: 1 })}>
     <div {...machine.Title(row, { base: ui({ textStyle: "label" }) })}>{row.title}</div>
     <div {...machine.Description(row, { base: ui({ textStyle: "body", color: tokens.color.text_muted }) })}>{row.description}</div>
     <button
      {...machine.ActionTrigger(row, { base: `button-secondary button-sm ${ui({ marginTop: tokens.spacing[2] })}` })}
     >{row.action}</button>
    </div>
    <button
     {...machine.CloseTrigger(row, { base: "button-ghost icon button-sm" })}
    ><span class={`i-lucide-x ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
   </div>
  </div>
 </template>
 </div>
</div>
