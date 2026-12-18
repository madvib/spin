<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { steps } from "@spinjs/spin/machines";

const stepper = steps({
  count: 4,
  titles: ["Profile", "Settings", "Sync", "Complete"],
  step: 1,
  orientation: "vertical",
});
</script>

<div {...stepper.Root({ base: ui({ width: "full" }) })}>
 <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
  <span class={ui({ textStyle: "label" })}>Onboarding</span>
  <span
   class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Step {stepper.value + 1} of {stepper.count}</span>
 </div>

 <ol {...stepper.List({ base: ui({ listStyleType: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", alignItems: "stretch", gap: tokens.spacing[1] }) })}>
  <template for={stepper.getItems()} as={row} key={row}>
   <li {...stepper.Item(row, { base: ui({ position: "relative", display: "flex", minWidth: 0, flexDirection: "column", alignItems: "start" }) })}>
    <button {...stepper.Trigger(row, { base: `${button({ tone: "bare" })} ${ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[3], backgroundColor: "transparent", textAlign: "left", fontSize: tokens.font.style.body.size })}` })}><span {...stepper.Indicator(row, {
      base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", borderRadius: tokens.radius.full, borderStyle: "solid", textStyle: "label" }),
      upcoming: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, color: tokens.color.text_muted }),
      complete: ui({ borderWidth: tokens.border.width_2, borderColor: tokens.color.border, backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
      current: ui({ borderWidth: tokens.border.width_2, borderColor: tokens.color.border, backgroundColor: tokens.color.surface, color: tokens.color.primary }),
    })}><span aria-hidden="true" show={stepper.getItemState(row).completed}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "code" })}`}></span></span><span aria-hidden="true" show={stepper.getItemState(row).completed === false && row === 0}><span class={`${icon("user", { size: "sm" })} ${ui({ textStyle: "code" })}`}></span></span><span aria-hidden="true" show={stepper.getItemState(row).completed === false && row === 1}><span class={`${icon("settings", { size: "sm" })} ${ui({ textStyle: "code" })}`}></span></span><span aria-hidden="true" show={stepper.getItemState(row).completed === false && row === 2}><span class={`${icon("refresh-cw", { size: "sm" })} ${ui({ textStyle: "code" })}`}></span></span><span aria-hidden="true" show={stepper.getItemState(row).completed === false && row === 3}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "code" })}`}></span></span></span><span class={ui({ display: "flex", flexDirection: "column" })}><span class={ui({ textStyle: "label" })}>{stepper.getItemTitle(row)}</span><span class={ui({ textStyle: "caption", color: tokens.color.text_muted })} show={row === 0}>Personal details</span><span class={ui({ textStyle: "caption", color: tokens.color.text_muted })} show={row === 1}>Account prefs</span><span class={ui({ textStyle: "caption", color: tokens.color.text_muted })} show={row === 2}>Sync data</span><span class={ui({ textStyle: "caption", color: tokens.color.text_muted })} show={row === 3}>All done</span></span></button><span show={row < stepper.count - 1} aria-hidden="true" {...stepper.Separator(row, {
      base: ui({ marginLeft: tokens.spacing[4], marginBlock: tokens.spacing[1], height: tokens.spacing[6], width: tokens.spacing[1], borderRadius: tokens.radius.full }),
      upcoming: ui({ backgroundColor: tokens.color.border }),
      current: ui({ backgroundColor: tokens.color.border }),
      complete: ui({ backgroundColor: tokens.color.primary }),
    })}></span>
   </li>
  </template>
 </ol>

 <div {...stepper.Progress({ base: ui({ marginTop: tokens.spacing[3], height: tokens.spacing[2], width: "full", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
  <div {...stepper.ProgressFill({ base: ui({ height: "full", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}></div>
 </div>

 <template for={stepper.getItems()} as={row} key={row}>
  <div {...stepper.Content(row, { base: ui({ marginTop: tokens.spacing[3] }) })}>
   <p class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>{stepper.getItemTitle(row)}</p>
  </div>
 </template>

 <div class={ui({ marginTop: tokens.spacing[3], display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
  <button {...stepper.PrevTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ states: { disabled: { opacity: 0.5, cursor: "not-allowed" } } })}` })}>Back</button>
  <button {...stepper.NextTrigger({ base: `${button({ size: "sm" })} ${ui({ states: { disabled: { opacity: 0.5, cursor: "not-allowed" } } })}` })}>Next</button>
 </div>
</div>
