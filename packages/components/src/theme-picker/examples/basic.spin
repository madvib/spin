<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { themePicker } from "../theme-picker.presentation.ts";

const s = themePicker({
  syncDocument: false,
  defaultValue: "minimal",
  themes: [
    { value: "minimal", label: "Minimal" },
    { value: "material", label: "Material" },
    { value: "neobrutalist", label: "Neobrutalist" },
    { value: "editorial", label: "Editorial" },
  ],
});
</script>

<div {...s.Root({ base: ui({ position: "relative", display: "block", width: "full" }) })}>
  <button
    {...s.Trigger({
      base: `${button({ tone: "bare" })} ${ui({ display: "flex", width: "full", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
    })}
  >
    <span {...s.TriggerSwatch({ base: ui({ display: "inline-flex", height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
    </span>
    <span {...s.TriggerLabel()}>{s.value}</span>
    <span {...s.TriggerIndicator({ base: `${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block", color: tokens.color.text_muted })}` })}></span>
  </button>
  <div {...s.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div {...s.Content({ base: "panel" })}>
      <div {...s.List({ base: "panel-list" })}>
        <template for={s.getItems()} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: `${button({ tone: "bare" })} ${ui({ display: "flex", width: "full", cursor: "default", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption", transitionProperty: "colors" })}`,
            })}
          >
            <span data-theme={row.value} {...s.ItemSwatch(row, { base: ui({ display: "inline-flex", height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
            </span>
            <span {...s.ItemLabel(row, { base: ui({ flex: 1 }) })}>{row.label}</span>
            <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.text_muted })}`} show={s.getItemState(row).dualMode}></span>
            <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4], color: tokens.color.primary })}` })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
