<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, panel } from "@spinjs/spin/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { themePicker } from "@spinjs/spin/machines";

const themes = themePicker({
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

<div {...themes.Root({ base: ui({ position: "relative", display: "inline-block" }) })}>
  <button
    {...themes.Trigger({
      base: `${button({ tone: "subtle", size: "sm" })} ${ui({ height: tokens.height.control_sm, paddingBlock: 0, whiteSpace: "nowrap" })}`,
    })}
  >
    <span {...themes.TriggerSwatch({ base: ui({ display: "inline-flex", height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
      <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
    </span>
    <span {...themes.TriggerLabel({ base: ui({ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{themes.selectedLabel}</span>
    <span {...themes.TriggerIndicator({ base: `${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block", color: tokens.color.text_muted })}` })}></span>
  </button>
  <div {...themes.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div {...themes.Content({ base: `${panel().root} ${ui({ width: min(tokens.spacing[64], sub(vw(100), rem(2))) })}` })}>
      <div {...themes.List({ base: `${panel().list}` })}>
        <template for={themes.getItems()} as={row} key={row.value}>
          <div
            {...themes.Item(row, {
              base: ui({ display: "flex", width: "full", cursor: "default", alignItems: "center", justifyContent: "start", textAlign: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", color: tokens.color.text, transitionProperty: "colors" }),
              highlighted: ui({ backgroundColor: tokens.color.surface }),
            })}
          >
            <span {...themes.ItemSwatch(row, { base: ui({ display: "inline-flex", flexShrink: 0, height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
              <span class={ui({ height: tokens.spacing[3], width: tokens.spacing[3], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
            </span>
            <span {...themes.ItemLabel(row, { base: ui({ flex: 1, minWidth: 0, textAlign: "start" }) })}>{row.label}</span>
            <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.text_muted })}`} show={themes.getItemState(row).dualMode}></span>
            <span show={themes.getItemState(row).selected} {...themes.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4], color: tokens.color.primary })}` })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
