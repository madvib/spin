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

<div {...themes.Root({ base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[2] }) })}>
  <template for={themes.getItems()} as={row} key={row.value}>
    <button
      {...themes.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "colors" })}`,
        selected: ui({ borderColor: tokens.color.primary, boxShadow: outset(0, 0, 0, 1, tokens.color.primary) }),
      })}
    >
      <span {...themes.ItemSwatch(row, { base: ui({ display: "inline-flex", height: tokens.spacing[3], alignItems: "center", gap: tokens.spacing[1] }) })}>
        <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
        <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
        <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.text })}></span>
      </span>
      <span {...themes.ItemLabel(row)}>{row.label}</span>
      <span show={themes.getItemState(row).selected} {...themes.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", height: tokens.spacing[3], width: tokens.spacing[3], color: tokens.color.primary })}` })}></span>
    </button>
  </template>
</div>
