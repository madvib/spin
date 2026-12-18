<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { outset, ui } from "@spinjs/spin";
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

<div {...themes.Root({ base: ui({ display: "grid", width: "full", gridTemplateColumns: 2, gap: tokens.spacing[3] }) })}>
  <template for={themes.getItems()} as={row} key={row.value}>
    <button
      {...themes.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "between", gap: 0, padding: 0, overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, textAlign: "left", transitionProperty: "all" })}`,
        selected: ui({ borderColor: tokens.color.primary, boxShadow: outset(0, 0, 0, 1, tokens.color.primary) }),
      })}
    >
      <span {...themes.ItemSwatch(row, { base: ui({ display: "block", width: "full", backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
        <span {...themes.ItemLabel(row, { base: ui({ display: "block", textStyle: "label" }) })}>{row.label}</span>
        <span class={ui({ marginTop: tokens.spacing[1], display: "inline-block", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption", color: tokens.color.on_primary })}>Aa</span>
      </span>
      <span class={ui({ display: "flex", width: "full", alignItems: "center", justifyContent: "between", backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}>
        <span>{row.value}</span>
        <span show={themes.getItemState(row).selected} {...themes.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.primary })}` })}></span>
      </span>
    </button>
  </template>
</div>
