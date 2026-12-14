<script lang="ts">
import { icon } from "studio-ui/icons";
import { inset, outset, pct, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button, panel } from "studio-ui/primitives";
import { select } from "@spinjs/runtime/select";

const s = select({});
</script>
<div {...s.Root({ base: ui({ position: "relative", minWidth: 0 }) })}>
  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...s.Trigger({
      base: `${button({ tone: "bare" })} ${ui({ display: "flex", height: tokens.spacing[8], minWidth: 0, flex: 1, alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "label", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
      open: ui({ backgroundColor: tokens.color.surface_raised }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    })}>
      <span {...s.ValueText({ base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "left" }) })}>
        <span show={s.getSelectedRows().length === 0} class={ui({ color: tokens.color.text_muted })}>Pick…</span>
        <template for={s.getSelectedRows()} as={row} key={row.value}>
          <span>{row.label}</span>
        </template>
      </span>
      <span {...s.TriggerIndicator({
        base: ui({ flexShrink: 0, color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        open: ui({ rotate: 180 }),
      })}><span class={`${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span></span>
    </button>
  </div>

  <div {...s.Positioner({
    base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown, left: 0, top: "full", marginTop: tokens.spacing[1], width: "full", transformOrigin: "top left", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, minWidth: rem(12) }),
    closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
  })}>
    <div {...s.Content({ base: `${panel({}).root} ${ui({ maxHeight: tokens.spacing[56], overflowY: "auto", overscrollBehavior: "contain" })}` })}>
      <div role="group" {...s.List({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], minWidth: 0 }) })}>
        <template for={s.getRows()} as={row} key={row.value}>
          <div {...s.Item(row, { base: ui({ display: "flex", cursor: "default", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
            <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            <span {...s.ItemIndicator(row, {
              base: ui({ flexShrink: 0, color: tokens.color.primary, opacity: 0, transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
              selected: ui({ opacity: 1 }),
            })}><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </div>
  </div>

  <select {...s.HiddenSelect({ base: ui({ position: "absolute", width: 1, height: 1, overflow: "hidden", whiteSpace: "nowrap", clipPath: inset(pct(50)) }) })} aria-hidden="true"></select>
</div>
