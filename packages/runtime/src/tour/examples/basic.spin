<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { tour } from "@spinjs/spin/machines";
import { min, outset, rem, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";

const guide = tour({
  label: "Tour",
  steps:
    '[{"id":"welcome","target":"#tour-basic-target","title":"Welcome","description":"This button starts nothing, but the spotlight finds it."},{"id":"confirm","target":"#tour-basic-confirm","title":"Confirm","description":"The spotlight follows to the next target."},{"id":"done","title":"Done","description":"No target — the card stands alone."}]',
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), flexDirection: "column", alignItems: "center", gap: tokens.spacing[4] })}>
  <button id="tour-basic-target"
    class={button({ tone: "secondary", size: "sm" })}>Feature button</button>
  <button id="tour-basic-confirm"
    class={button({ tone: "secondary", size: "sm" })}>Confirm button</button>
  <button
    {...guide.StartTrigger({ base: button({ size: "sm" }) })}>Start tour</button>
</div>
<div {...guide.Root({ base: ui({ display: "contents" }) })}>
  <div
    show={guide.active}
    {...guide.Backdrop({ base: ui({ pointerEvents: "none", position: "fixed", inset: 0, zIndex: tokens.z_index.modal, backgroundColor: tokens.color.surface_sunken, opacity: 0.7, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}></div>

  <div
    show={guide.active}
    {...guide.Spotlight({ base: ui({ pointerEvents: "none", position: "fixed", zIndex: tokens.z_index.modal, borderRadius: tokens.radius.lg, boxShadow: outset(0, 0, 0, 2, tokens.color.primary), transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}></div>

  <div
    {...guide.Positioner({
      base: ui({ position: "fixed", zIndex: tokens.z_index.modal, width: min(rem(20), vw(90)), borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      inactive: ui({ pointerEvents: "none", visibility: "invisible", opacity: 0 }),
    })}>
    <div {...guide.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
      <template for={guide.getTextRows()} as={row} key={row.key}>
        <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
          <span {...guide.Title({ base: ui({ textStyle: "label" }) })}>{row.title}</span>
          <span {...guide.ProgressText({ base: ui({ textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" }) })}>{row.progress}</span>
        </div>
        <p {...guide.Description({ base: ui({ color: tokens.color.text_muted }) })}>{row.description}</p>
      </template>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
          <button
            {...guide.PrevTrigger({ base: button({ tone: "ghost", size: "sm" }) })}>Back</button>
          <button
            {...guide.NextTrigger({ base: button({ size: "sm" }) })}>Next</button>
        </div>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
          <button
            {...guide.SkipTrigger({ base: button({ tone: "ghost", size: "sm" }) })}>Skip</button>
          <button
            {...guide.DismissTrigger({ base: button({ tone: "ghost", size: "icon" }) })}>
            <span class={icon("close")} aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
  </div>
</div>
