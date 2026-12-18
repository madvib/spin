<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { flex, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { steps } from "@spinjs/spin/machines";

const stepper = steps({
  count: 4,
  titles: ["Profile", "Settings", "Sync", "Complete"],
  step: 1,
});
</script>

<div {...stepper.Root({ base: ui({ width: "full" }) })}>
 <ol {...stepper.List({ base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", listStyleType: "none", margin: 0, padding: 0, columnGap: tokens.spacing[1], rowGap: tokens.spacing[1] }) })}>
  <template for={stepper.getItems()} as={row} key={row}>
   <li {...stepper.Item(row, { base: ui({ position: "relative", display: "flex", alignItems: "center", marginBlockStart: 0, flex: flex(1, 1, "auto"), states: { last: { flex: flex(0, 1, "auto") } } }) })}>
    <button {...stepper.Trigger(row, { base: `${button({ tone: "bare" })} ${ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[3], backgroundColor: "transparent", textAlign: "left", fontSize: tokens.font.style.body.size })}` })}><span {...stepper.Indicator(row, {
      base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", borderRadius: tokens.radius.full, borderStyle: "solid", textStyle: "label" }),
      upcoming: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, color: tokens.color.text_muted }),
      complete: ui({ borderWidth: tokens.border.width_2, borderColor: tokens.color.border, backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
      current: ui({ borderWidth: tokens.border.width_2, borderColor: tokens.color.border, backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
    })}><span class={`${icon("user", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row === 0}></span><span class={`${icon("settings", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row === 1}></span><span class={`${icon("refresh-cw", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row === 2}></span><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row === 3}></span></span><span class={ui({ textStyle: "label" })}>{stepper.getItemTitle(row)}</span></button><span show={row < stepper.count - 1} aria-hidden="true" {...stepper.Separator(row, {
      base: ui({ marginInline: tokens.spacing[3], height: tokens.spacing[1], flex: 1 }),
      upcoming: ui({ backgroundColor: tokens.color.border }),
      current: ui({ backgroundColor: tokens.color.border }),
      complete: ui({ backgroundColor: tokens.color.primary }),
    })}></span>
   </li>
  </template>
 </ol>
 <template for={stepper.getItems()} as={row} key={row}>
  <div {...stepper.Content(row)}></div>
 </template>
</div>
