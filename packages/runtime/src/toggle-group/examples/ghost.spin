<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { toggleGroup } from "@spinjs/spin/machines";

const toggle = toggleGroup({
  items: [
    { value: "sm", label: "S" },
    { value: "md", label: "M" },
    {
      value: "lg",
      label: "L",
    },
    { value: "xl", label: "XL" },
  ],
  defaultValue: ["md"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...toggle.Root({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <template for={toggle.getItems()} as={row} key={row.value}>
      <button {...toggle.Item(row, {
        base: ui({ backgroundColor: "transparent", borderWidth: 0, borderColor: "transparent", boxShadow: "none", color: "inherit", fontWeight: "normal", letterSpacing: "normal", textTransform: "none", minHeight: 0, cursor: "pointer", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } }),
        on: ui({ backgroundColor: tokens.color.surface_raised }),
        off: ui({ color: tokens.color.text_muted }),
      })}>{row.label}</button>
    </template>
  </div>
</div>
