<script lang="ts">
import { icon } from "spin/icons";
import { button, hide, label } from "@spinjs/components/primitives";
import { outset, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { select } from "../select.presentation.ts";

const s = select({
  items: [
    { "value": "react", "label": "React" },
    { "value": "vue", "label": "Vue" },
    { "value": "angular", "label": "Angular" },
    { "value": "svelte", "label": "Svelte" },
    { "value": "ui-design", "label": "UI Design" },
    { "value": "ux-design", "label": "UX Design" },
    { "value": "graphic-design", "label": "Graphic Design" },
    { "value": "product-management", "label": "Product Management" },
    { "value": "marketing", "label": "Marketing" },
    { "value": "sales", "label": "Sales" },
  ],
});
</script>
<div {...s.Root({ base: ui({ position: "relative", width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label {...s.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Category</label>

  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...s.Trigger({
      base: `${button({ tone: "bare" })} ${ui({ display: "flex", height: tokens.spacing[8], minWidth: 0, flex: 1, alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], textStyle: "label", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
      open: ui({ backgroundColor: tokens.color.surface_raised, borderColor: tokens.color.border_strong }),
      focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
      disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    })}>
      <span {...s.ValueText({ base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "left" }) })}>
        <template for={s.getSelectedRows()} as={row} key={row.value}>
          <span>{row.label}</span>
        </template>
      </span>
      <span {...s.TriggerIndicator({
        base: ui({ flexShrink: 0, color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        open: ui({ rotate: 180 }),
      })}><span class={`${icon("chevron-down", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
    </button>
    <button
      aria-hidden="true"
      tabindex="-1"
      {...s.ClearTrigger({
        base: `${button({ tone: "ghost", size: "sm" })} ${ui({ minWidth: tokens.height.control, minHeight: tokens.spacing[6], paddingInline: 0, aspectRatio: 1, display: "flex", height: tokens.spacing[6], width: tokens.spacing[6], flexShrink: 0, alignItems: "center", justifyContent: "center", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface } } })}`,
      })}
    ><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
  </div>

  <div {...s.Positioner({
    base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown, left: 0, top: "full", marginTop: tokens.spacing[1], width: "full", transformOrigin: "top left", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, minWidth: rem(12) }),
    closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
  })}>
    <div {...s.Content({ base: ui({ maxHeight: tokens.spacing[56], overflowY: "auto", overscrollBehavior: "contain", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], boxShadow: tokens.shadow.lg }) })}>
      <div role="group" {...s.List({ base: ui({ display: "flex", flexDirection: "column", padding: tokens.spacing[1] }) })}>
        <template for={s.getRows()} as={row} key={row.value}>
          <div {...s.Item(row, {
            base: ui({ display: "flex", cursor: "default", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
            highlighted: ui({ backgroundColor: tokens.color.surface }),
            disabled: ui({ opacity: 0.5, pointerEvents: "none" }),
          })}>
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

  <select {...s.HiddenSelect({ base: hide() })} aria-hidden="true"></select>
</div>
