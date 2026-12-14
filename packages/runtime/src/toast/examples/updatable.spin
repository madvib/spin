<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { uniqueId as toastId } from "@spinjs/runtime/runtime";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { toast } from "@spinjs/runtime/toast";

const machine = toast({
 placement: "bottom",
});

</script>
<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[3] })}>
 <button on:click={() => machine.create({
   id: toastId("progress"), title: "Uploading...", description: "Starting.", type: "loading",
 })} class={button({ tone: "secondary", size: "sm" })}>Run toast</button>
 <div {...machine.Group({ base: ui({ pointerEvents: "none", position: "fixed", zIndex: tokens.z_index.toast, display: "flex", flexDirection: "column" }) })}>
 <template for={machine.getToasts()} as={row} key={row.id}>
  <div {...machine.Toast(row, {
   base: ui({ pointerEvents: "auto", position: "absolute", width: "fit", maxWidth: min(rem(24), sub(vw(100), rem(2))), transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
   bottom: ui({ bottom: 0 }),
   alignCenter: ui({ insetInline: tokens.spacing[4], marginInline: "auto" }),
  })} use:autoplay={{
    enabled: row.type === "loading" && row.status !== "dismissing",
    interval: 1200,
    onTick: (step) => machine.update(row.id, step < 3
      ? { description: `Part ${step} of 3.` }
      : { title: "Upload complete!", description: "Done.", type: "success", duration: 5000 }),
  }}>
   <div
    class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}>
    <span
     aria-hidden="true"
     data-type={row.type}
     class={ui({ marginTop: tokens.spacing[1], flexShrink: 0, color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}
    ><span class={`${icon("circle", { size: "sm" })} ${ui({ textStyle: "caption", width: tokens.spacing[3], height: tokens.spacing[3] })}`} aria-hidden="true"></span></span>
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], minWidth: 0, flex: 1 })}>
     <div {...machine.Title(row, { base: ui({ textStyle: "label" }) })}>{row.title}</div>
     <div {...machine.Description(row, { base: ui({ textStyle: "caption", color: tokens.color.text_muted }) })}>{row.description}</div>
     <button
      {...machine.ActionTrigger(row, { base: `${button({ tone: "secondary", size: "sm" })} ${ui({ marginTop: tokens.spacing[2] })}` })}
     >{row.action}</button>
    </div>
    <button
     {...machine.CloseTrigger(row, { base: button({ tone: "ghost", size: "icon" }) })}
    ><span class={icon("close")} aria-hidden="true"></span></button>
   </div>
  </div>
 </template>
 </div>
</div>
