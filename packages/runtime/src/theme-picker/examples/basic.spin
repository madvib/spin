<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, panel } from "@spinjs/runtime/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { themePicker } from "@spinjs/runtime/theme-picker";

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

<div {...s.Root({ base: ui({ position: "relative", display: "inline-block" }) })}>
  <button
    {...s.Trigger({
      base: `${button({ tone: "subtle", size: "sm" })} ${ui({ height: tokens.height.control_sm, paddingBlock: 0, whiteSpace: "nowrap" })}`,
    })}
  >
    <span {...s.TriggerSwatch({ base: ui({ display: "inline-flex", height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
    </span>
    <span {...s.TriggerLabel({ base: ui({ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{s.selectedLabel}</span>
    <span {...s.TriggerIndicator({ base: `${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block", color: tokens.color.text_muted })}` })}></span>
  </button>
  <div {...s.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div {...s.Content({ base: `${panel().root} ${ui({ width: min(tokens.spacing[64], sub(vw(100), rem(2))) })}` })}>
      <div {...s.List({ base: `${panel().list}` })}>
        <template for={s.getItems()} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: ui({ display: "flex", width: "full", cursor: "default", alignItems: "center", justifyContent: "start", textAlign: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", color: tokens.color.text, transitionProperty: "colors" }),
              highlighted: ui({ backgroundColor: tokens.color.surface }),
            })}
          >
            <span {...s.ItemSwatch(row, { base: ui({ display: "inline-flex", flexShrink: 0, height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
            </span>
            <span {...s.ItemLabel(row, { base: ui({ flex: 1, minWidth: 0, textAlign: "start" }) })}>{row.label}</span>
            <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.text_muted })}`} show={s.getItemState(row).dualMode}></span>
            <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4], color: tokens.color.primary })}` })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
