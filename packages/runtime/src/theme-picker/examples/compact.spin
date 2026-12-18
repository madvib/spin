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

<div {...themes.Root({ base: ui({ position: "relative", display: "inline-flex" }) })}>
  <button
    {...themes.Trigger({
      base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
    })}
  >
    <span class={`${icon("palette", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`}></span>
    <span {...themes.TriggerLabel({ base: ui({ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{themes.selectedLabel}</span>
  </button>
  <div {...themes.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div {...themes.Content({ base: `${panel().root} ${ui({ width: min(tokens.spacing[64], sub(vw(100), rem(2))) })}` })}>
      <div {...themes.List({ base: panel().list })}>
        <template for={themes.getItems()} as={row} key={row.value}>
          <div
            {...themes.Item(row, {
              base: ui({ display: "flex", width: "full", cursor: "default", alignItems: "center", justifyContent: "start", textAlign: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", color: tokens.color.text, transitionProperty: "colors" }),
              highlighted: ui({ backgroundColor: tokens.color.surface }),
            })}
          >
            <span {...themes.ItemLabel(row, { base: ui({ flex: 1, minWidth: 0, textAlign: "start" }) })}>{row.label}</span>
            <span show={themes.getItemState(row).selected} {...themes.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.primary })}` })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
