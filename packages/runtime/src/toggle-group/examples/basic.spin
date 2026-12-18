<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { toggleGroup } from "@spinjs/spin/machines";

const toggle = toggleGroup({
  items: [
    { value: "left", label: "Left" },
    {
      value: "center",
      label: "Center",
    },
    { value: "right", label: "Right" },
  ],
  defaultValue: ["left"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...toggle.Root({
    base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }),
    vertical: ui({ flexDirection: "column" }),
  })}>
    <template for={toggle.getItems()} as={row} key={row.value}>
      <button {...toggle.Item(row, {
        base: toggle.multiple ? ui({ display: "inline-flex", width: "fit", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2], minHeight: 0, textStyle: "label", backgroundColor: "transparent", borderWidth: 0, borderColor: "transparent", borderRadius: tokens.radius.md, boxShadow: "none", color: "inherit", cursor: "pointer", userSelect: "none", textAlign: "center", whiteSpace: "nowrap", paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } }) : ui({ backgroundColor: "transparent", borderWidth: 0, borderColor: "transparent", boxShadow: "none", color: "inherit", fontWeight: "normal", letterSpacing: "normal", textTransform: "none", minHeight: 0, cursor: "pointer", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } }),
        on: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
        off: ui({ color: tokens.color.text_muted }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })}>{row.label}</button>
    </template>
  </div>
</div>
