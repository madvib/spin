<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { cx, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toast } from "../toast.presentation.ts";

const machine = toast({
 placement: "bottom",
});
</script>
<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}>
 <div class={ui({ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: tokens.spacing[2] })}>
  <button data-fire="" data-title="Done" data-description="It worked."
   data-type="success" data-duration="5000" data-action=""
   class={button({ tone: "secondary", size: "sm" })}>Success</button>
  <button data-fire="" data-title="Careful" data-description="Check this."
   data-type="warning" data-duration="5000" data-action=""
   class={button({ tone: "secondary", size: "sm" })}>Warning</button>
  <button data-fire="" data-title="Failed" data-description="Try again."
   data-type="error" data-duration="5000" data-action=""
   class={button({ tone: "secondary", size: "sm" })}>Error</button>
  <button data-fire="" data-title="FYI" data-description="Heads up."
   data-type="info" data-duration="5000" data-action=""
   class={button({ tone: "secondary", size: "sm" })}>Info</button>
 </div>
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
     </div>
     <button
      {...machine.CloseTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>X</button>
    </div>
   </div>
  </template>
 </div>
</div>
