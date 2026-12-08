<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { listbox } from "../listbox.presentation.ts";

const s = listbox({
  items: [
    { "value": "figma", "label": "Figma" },
    { "value": "photoshop", "label": "Photoshop" },
    { "value": "illustrator", "label": "Illustrator" },
    { "value": "sketch", "label": "Sketch" },
    { "value": "framer", "label": "Framer" },
    { "value": "vscode", "label": "VS Code" },
    { "value": "xd", "label": "Adobe XD" },
  ],
  multiple: true,
  value: ["figma","vscode"],
});
</script>

<div {...s.Root({ base: ui({ width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label
    {...s.Label({
      base: ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    })}>Design & Development Tools</label>

  <span
    {...s.ValueText({
      base: ui({ display: "block", textStyle: "body", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      empty: ui({ display: "none" }),
    })}
  >{s.valueAsString}</span>

  <div
    {...s.Content({ base: `panel ${ui({ maxHeight: tokens.spacing[60], overflowY: "auto" })}` })}
  >
    <template for={s.getBlocks()} as={block} key={block.id}>
      <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
        <span
          {...s.ItemGroupLabel(block, {
            base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }),
          })}>{block.label}</span>
        <template for={s.getRows(block)} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
              highlighted: ui({ backgroundColor: tokens.color.surface }),
              selected: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected }),
              disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
            })}
          >
            <span class={ui({ flexShrink: 0, textStyle: "body", color: tokens.color.text_muted })} aria-hidden="true"><span show={row.value === "figma"} class={`i-lucide-frame ${ui({ display: "inline-block" })}`}></span><span show={row.value === "photoshop"} class={`i-lucide-image ${ui({ display: "inline-block" })}`}></span><span show={row.value === "illustrator"} class={`i-lucide-pen-tool ${ui({ display: "inline-block" })}`}></span><span show={row.value === "sketch"} class={`i-lucide-square-dashed ${ui({ display: "inline-block" })}`}></span><span show={row.value === "framer"} class={`i-lucide-layers ${ui({ display: "inline-block" })}`}></span><span show={row.value === "vscode"} class={`i-lucide-code ${ui({ display: "inline-block" })}`}></span><span show={row.value === "xd"} class={`i-lucide-droplet ${ui({ display: "inline-block" })}`}></span></span>
            <span
              {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            <span
              aria-hidden="true"
              {...s.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.primary }) })}
            ><span class={`i-lucide-check ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>
