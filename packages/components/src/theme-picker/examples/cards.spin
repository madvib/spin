<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { outset, ui } from "@spinjs/components/styles";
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

<div {...s.Root({ base: ui({ display: "grid", width: "full", gridTemplateColumns: 2, gap: tokens.spacing[3] }) })}>
  <template for={s.getItems()} as={row} key={row.value}>
    <button
      data-theme={row.value}
      {...s.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "between", gap: 0, padding: 0, overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, textAlign: "left", transitionProperty: "all" })}`,
        selected: ui({ borderColor: tokens.color.primary, boxShadow: outset(0, 0, 0, 1, tokens.color.primary) }),
      })}
    >
      <span {...s.ItemSwatch(row, { base: ui({ display: "block", width: "full", backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
        <span {...s.ItemLabel(row, { base: ui({ display: "block", textStyle: "label" }) })}>{row.label}</span>
        <span class={ui({ marginTop: tokens.spacing[1], display: "inline-block", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption", color: tokens.color.on_primary })}>Aa</span>
      </span>
      <span class={ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}>
        <span>{row.value}</span>
        <span show={s.getItemState(row).selected} {...s.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.primary })}` })}></span>
      </span>
    </button>
  </template>
</div>
