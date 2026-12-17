<script lang="ts">
import { toggleGroup } from "@spinjs/spin/toggle-group";
import { ui } from "@spinjs/spin";
import { button } from "studio-ui/primitives";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";

const tools = toggleGroup({
  items: [
    { value: "interact", label: "Interact" },
    { value: "inspect", label: "Inspect" },
    { value: "annotate", label: "Annotate" },
  ],
  deselectable: false,
  defaultValue: ["interact"],
});
</script>
<div aria-label="Pointer tool" {...tools.Root({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
  <template for={tools.getItems()} as={tool} key={tool.value}>
    <button aria-label={tool.label} title={tool.value === "inspect" ? "Inspect under pointer · Alt Shift I" : tool.value === "annotate" ? "Annotate or capture a screenshot" : tool.label} {...tools.Item(tool, {
      base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2], height: tokens.spacing[10], paddingInline: tokens.spacing[3], borderRadius: tokens.radius.md, textStyle: "label", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard })}`,
      on: ui({ color: tokens.color.on_primary, backgroundColor: tokens.color.primary }),
      off: ui({ color: tokens.color.text, backgroundColor: "transparent", states: { hover: { backgroundColor: tokens.color.surface_raised } } }),
    })}>
      <span aria-hidden="true" show={tool.value === "interact"} class={icon("mouse-pointer-2", { size: "md" })}></span>
      <span aria-hidden="true" show={tool.value === "inspect"} class={icon("square-mouse-pointer", { size: "md" })}></span>
      <span aria-hidden="true" show={tool.value === "annotate"} class={icon("message-square", { size: "md" })}></span>
      <span show={tool.value === "inspect"} class={ui({ display: { base: "none", sm: "inline" } })}>Inspect</span>
    </button>
  </template>
</div>
