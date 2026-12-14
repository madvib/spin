<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field, hide, label, panel } from "@spinjs/runtime/primitives";
import { cx, min, pct, ui, vh } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { select } from "@spinjs/runtime/select";

const view = props({ label: "Fruit" });

const s = select({
  items: [
    { "value": "apple", "label": "Apple" },
    { "value": "banana", "label": "Banana" },
    { "value": "cherry", "label": "Cherry" },
    { "value": "date", "label": "Date" },
  ],
});
</script>
<div {...s.Root({ base: ui({ position: "relative", width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label {...s.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>{view.label}</label>

  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button {...s.Trigger({
      base: cx(field(), ui({ display: "flex", flex: 1, alignItems: "center", gap: tokens.spacing[2], cursor: "pointer" })),
      open: ui({ borderColor: tokens.color.focus_ring }),
      disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    })}>
      <span {...s.ValueText({
        base: ui({ minWidth: 0, flex: 1, overflowWrap: "anywhere", textAlign: "start" }),
        placeholder: ui({ color: tokens.color.text_muted }),
      })}>{s.valueAsString || "Choose an option"}</span>
      <span {...s.TriggerIndicator({
        base: ui({ flexShrink: 0, color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        open: ui({ rotate: 180 }),
      })}><span class={`${icon("chevron-down", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
    </button>
    <button {...s.ClearTrigger({
      base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: tokens.height.control_sm, flexShrink: 0, paddingInline: 0, color: tokens.color.text_muted })),
    })}><span class={icon("close", { size: "sm" })} aria-hidden="true"></span></button>
  </div>

  <div {...s.Positioner({
    base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown, insetInlineStart: 0, insetBlockStart: pct(100), marginTop: tokens.spacing[1], width: "full" }),
  })}>
    <div {...s.Content({ base: cx(panel().root, ui({ maxHeight: min(tokens.spacing[56], vh(50)), overflowY: "auto", overscrollBehavior: "contain" })) })}>
      <div {...s.List({ base: panel().list })}>
        <template for={s.getRows()} as={row} key={row.value}>
          <div {...s.Item(row, {
            base: ui({ display: "flex", cursor: "default", alignItems: "center", gap: tokens.spacing[2], textStyle: "body-sm" }),
            disabled: ui({ opacity: 0.5 }),
          })}>
            <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1 }) })}>{row.label}</span>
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
