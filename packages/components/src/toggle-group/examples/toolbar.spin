<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "bold", "label": "Bold" }, {
    "value": "italic",
    "label": "Italic",
  }, { "value": "underline", "label": "Underline" }],
  multiple: true,
  defaultValue: ["bold"],
});
</script>

<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" })}>
  <div {...s.Root({ base: ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[2] }) })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: `${button({ tone: "bare" })} ${ui({ borderRadius: tokens.radius.md, padding: tokens.spacing[2], transitionProperty: "all", states: { hover: { backgroundColor: tokens.color.surface } } })}`,
        on: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
        off: ui({ color: tokens.color.text_muted }),
      })}><span aria-hidden="true"><span show={row.value === "bold"} class={`${icon("bold", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body" })}`}></span><span show={row.value === "italic"} class={`${icon("italic", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body" })}`}></span><span show={row.value === "underline"} class={`${icon("underline", { size: "sm" })} ${ui({ display: "inline-block", textStyle: "body" })}`}></span></span></button>
    </template>
  </div>
</div>
