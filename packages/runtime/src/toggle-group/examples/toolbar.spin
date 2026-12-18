<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { toggleGroup } from "@spinjs/spin/machines";

const toggle = toggleGroup({
  items: [
    { value: "bold", label: "Bold" },
    {
      value: "italic",
      label: "Italic",
    },
    { value: "underline", label: "Underline" },
  ],
  multiple: true,
  defaultValue: ["bold"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...toggle.Root({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[2] }) })}>
    <template for={toggle.getItems()} as={row} key={row.value}>
      <button {...toggle.Item(row, {
        base: ui({ display: "inline-flex", width: "fit", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2], minHeight: 0, textStyle: "label", backgroundColor: "transparent", borderWidth: 0, borderColor: "transparent", borderRadius: tokens.radius.md, boxShadow: "none", color: "inherit", cursor: "pointer", userSelect: "none", textAlign: "center", whiteSpace: "nowrap", padding: tokens.spacing[2], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } }),
        on: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
        off: ui({ color: tokens.color.text_muted }),
      })}><span aria-hidden="true"><span show={row.value === "bold"} class={`${icon("bold", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body", width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span><span show={row.value === "italic"} class={`${icon("italic", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body", width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span><span show={row.value === "underline"} class={`${icon("underline", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body", width: tokens.spacing[4], height: tokens.spacing[4] })}`}></span></span></button>
    </template>
  </div>
</div>
