<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { cx, rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { datePicker } from "@spinjs/spin/machines";

const datePick = datePicker({});
</script>
<div class={ui({ position: "relative", width: "full", maxWidth: rem(20) })}>
  <label class={ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })} for={datePick.Trigger()["id"]}>Date</label>

  <button {...datePick.Trigger({
    base: `${button({ tone: "secondary", size: "sm" })} ${ui({ width: "full", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}`,
    open: ui({ borderColor: tokens.color.primary }),
  })}>
    <span class={ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[1] })}>
      <template for={datePick.getValueTextRows()} as={row} key={row.value}>
        <span show={!row.first} aria-hidden="true">–</span>
        <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}>{row.text}</span>
      </template>
    </span>
    <span {...datePick.TriggerIndicator({
      base: `${icon("chevron-down", { size: "sm" })} ${ui({ flexShrink: 0, textStyle: "caption", transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      open: ui({ rotate: 180 }),
    })}></span>
  </button>

  <div {...datePick.Content({
    base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "full", transformOrigin: "top left", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
  })}>
    <div class={ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg })}>
      <div class={ui({ marginBottom: tokens.spacing[2], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
        <button {...datePick.PrevTrigger({ base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={`${icon("chevron-left", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>
        </button>
        <button {...datePick.ViewControl({ base: button({ tone: "ghost", size: "sm" }) })}>
          <template for={datePick.getViewTextRows()} as={row} key={row.value}>
            <span>{row.text}</span>
          </template>
        </button>
        <button {...datePick.NextTrigger({ base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={`${icon("chevron-right", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>
        </button>
      </div>

      <div {...datePick.Grid()}>
        <template for={datePick.getWeekdayLabels()} as={day_}>
          <span class={ui({ textAlign: "center", textStyle: "caption-emphasized", color: tokens.color.text_muted })}>{day_}</span>
        </template>
        <template for={datePick.getCells()} as={cell} key={cell.key}>
          <button {...datePick.Cell(cell, {
            base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[7], borderRadius: tokens.radius.sm, fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface, color: tokens.color.text }, focusVisible: { outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: tokens.color.focus_ring } } })}`,
            selected: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.primary, states: { hover: { backgroundColor: tokens.color.selected, color: tokens.color.on_selected } } }),
            inRange: ui({ backgroundColor: tokens.color.surface_sunken, color: tokens.color.text }),
            disabled: ui({ pointerEvents: "none", opacity: 0.4 }),
            outside: ui({ opacity: 0.6 }),
          })}>{datePick.Cell(cell).text}</button>
        </template>
      </div>

      <div class={ui({ marginTop: tokens.spacing[2], display: "flex", justifyContent: "end" })}>
        <button {...datePick.ClearTrigger({ base: button({ tone: "ghost", size: "sm" }) })}>Clear</button>
      </div>
    </div>
  </div>
</div>
