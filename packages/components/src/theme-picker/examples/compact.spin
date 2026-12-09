<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { themePicker } from "../theme-picker.presentation.ts";

const s = themePicker({
  syncDocument: false,
  defaultValue: "silk",
  themes: [
    { value: "silk", label: "Silk" },
    { value: "neobrut", label: "Neobrut", modes: ["light"] },
    { value: "nord", label: "Nord" },
    { value: "synthwave", label: "Synthwave", modes: ["dark"] },
  ],
});
</script>

<div {...s.Root({ base: ui({ position: "relative", display: "inline-flex" }) })}>
  <button
    {...s.Trigger({
      base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
    })}
  >
    <span class={`${icon("palette", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`}></span>
    <span {...s.TriggerLabel()}>{s.value}</span>
  </button>
  <div {...s.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div {...s.Content({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[1], boxShadow: tokens.shadow.lg }) })}>
      <div {...s.List()}>
        <template for={s.getItems()} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: `${button({ tone: "bare" })} ${ui({ display: "flex", width: "full", cursor: "default", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
            })}
          >
            <span {...s.ItemLabel(row, { base: ui({ flex: 1 }) })}>{row.label}</span>
            <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.primary })}` })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
