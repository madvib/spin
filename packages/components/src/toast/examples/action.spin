<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { cx, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toast } from "../toast.presentation.ts";

const machine = toast({
 placement: "bottom",
});
</script>
<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[3] })}>
 <button data-fire="" data-title="Update ready"
  data-description="Restart to apply." data-type="info" data-duration="8000"
  data-action="Restart"
  class={button({ size: "sm" })}>Show toast</button>
 <div {...machine.Group({ base: ui({ pointerEvents: "none", position: "fixed", zIndex: tokens.z_index.toast, display: "flex", width: "full", flexDirection: "column" }) })}>
  <template for={machine.getToasts()} as={row} key={row.id}>
   <div {...machine.Toast(row, {
    base: ui({ pointerEvents: "auto", position: "absolute", maxWidth: rem(38), transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    bottom: ui({ bottom: 0 }),
    alignCenter: ui({ insetInline: tokens.spacing[4], marginInline: "auto" }),
   })}>
    <div
     class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.lg })}>
     <div class={ui({ minWidth: 0, flex: 1 })}>
      <div {...machine.Title(row, { base: ui({ textStyle: "label" }) })}>{row.title}</div>
      <div {...machine.Description(row, { base: ui({ textStyle: "body", color: tokens.color.text_muted }) })}>{row.description}</div>
      <button
       {...machine.ActionTrigger(row, { base: `${button({ tone: "secondary", size: "sm" })} ${ui({ marginTop: tokens.spacing[2] })}` })}>{row.action}</button>
     </div>
     <button
      {...machine.CloseTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>X</button>
    </div>
   </div>
  </template>
 </div>
</div>
