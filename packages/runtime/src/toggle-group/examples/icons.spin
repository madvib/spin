<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { toggleGroup } from "@spinjs/spin/machines";

const toggle = toggleGroup({
  items: [
    { value: "grid", label: "Grid" },
    {
      value: "list",
      label: "List",
    },
    { value: "calendar", label: "Calendar" },
  ],
  defaultValue: ["grid"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...toggle.Root({
    base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }),
    vertical: ui({ flexDirection: "column" }),
  })}>
    <template for={toggle.getItems()} as={row} key={row.value}>
      <button {...toggle.Item(row, {
        base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], backgroundColor: "transparent", borderWidth: 0, borderColor: "transparent", boxShadow: "none", color: "inherit", fontWeight: "normal", letterSpacing: "normal", textTransform: "none", minHeight: 0, cursor: "pointer", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } }),
        on: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
        off: ui({ color: tokens.color.text_muted }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })}><span aria-hidden="true"><span show={row.value === "grid"} class={`${icon("layout-grid", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body", width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span><span show={row.value === "list"} class={`${icon("list", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body", width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span><span show={row.value === "calendar"} class={`${icon("calendar", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body", width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span></span>{row.label}</button>
    </template>
  </div>
</div>
