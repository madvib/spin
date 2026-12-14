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
<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}>
 <div class={ui({ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: tokens.spacing[2] })}>
  <button on:click={() => machine.create({
    id: toastId("success"), title: "Done", description: "It worked.", type: "success", duration: 5000,
  })}
   class={button({ tone: "secondary", size: "sm" })}>Success</button>
  <button on:click={() => machine.create({
    id: toastId("warning"), title: "Careful", description: "Check this.", type: "warning", duration: 5000,
  })}
   class={button({ tone: "secondary", size: "sm" })}>Warning</button>
  <button on:click={() => machine.create({
    id: toastId("error"), title: "Failed", description: "Try again.", type: "error", duration: 5000,
  })}
   class={button({ tone: "secondary", size: "sm" })}>Error</button>
  <button on:click={() => machine.create({
    id: toastId("info"), title: "FYI", description: "Heads up.", type: "info", duration: 5000,
  })}
   class={button({ tone: "secondary", size: "sm" })}>Info</button>
 </div>
 <div {...machine.Group({ base: ui({ pointerEvents: "none", position: "fixed", zIndex: tokens.z_index.toast, display: "flex", flexDirection: "column" }) })}>
  <template for={machine.getToasts()} as={row} key={row.id}>
   <div {...machine.Toast(row, {
    base: ui({ pointerEvents: "auto", position: "absolute", width: "fit", maxWidth: min(rem(24), sub(vw(100), rem(2))), transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    bottom: ui({ bottom: 0 }),
    alignCenter: ui({ insetInline: tokens.spacing[4], marginInline: "auto" }),
   })}>
    <div
     class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg })}>
     <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], minWidth: 0, flex: 1 })}>
      <div {...machine.Title(row, { base: ui({ textStyle: "label" }) })}>{row.title}</div>
      <div {...machine.Description(row, { base: ui({ textStyle: "caption", color: tokens.color.text_muted }) })}>{row.description}</div>
     </div>
     <button
      {...machine.CloseTrigger(row, { base: button({ tone: "ghost", size: "icon" }) })}><span class={icon("close")} aria-hidden="true"></span></button>
    </div>
   </div>
  </template>
 </div>
</div>
