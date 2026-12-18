<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { insetShadow, ui } from "@spinjs/spin";
import { label, panel } from "@spinjs/spin/primitives";
import { tokens } from "@spinjs/theme/tokens";
import { listbox } from "@spinjs/spin/machines";

const list = listbox({
  items: [
    { value: "figma", label: "Figma" },
    { value: "photoshop", label: "Photoshop" },
    { value: "illustrator", label: "Illustrator" },
    { value: "sketch", label: "Sketch" },
    { value: "framer", label: "Framer" },
    { value: "vscode", label: "VS Code" },
    { value: "xd", label: "Adobe XD" },
  ],
  multiple: true,
  value: ["figma", "vscode"],
});
</script>

<div {...list.Root({ base: ui({ width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label
    {...list.Label({
      base: `${label()} ${ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    })}>Design & Development Tools</label>

  <span
    {...list.ValueText({
      base: ui({ display: "block", textStyle: "body", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      empty: ui({ display: "none" }),
    })}
  >{list.valueAsString}</span>

  <div
    {...list.Content({ base: `${panel().root} ${ui({ maxHeight: tokens.spacing[60], overflowY: "auto" })}` })}
  >
    <template for={list.getBlocks()} as={block} key={block.id}>
      <div {...list.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
        <span
          {...list.ItemGroupLabel(block, {
            base: ui({ display: "block", paddingInline: tokens.spacing[2], textStyle: "caption-emphasized", color: tokens.color.text_muted }),
          })}>{block.label}</span>
        <template for={list.getRows(block)} as={row} key={row.value}>
          <div
            {...list.Item(row, {
              base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "label-regular", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
              highlighted: ui({ backgroundColor: tokens.color.surface, boxShadow: insetShadow(2, 0, 0, 0, tokens.color.primary) }),
              selected: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected }),
              disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
            })}
          >
            <span class={ui({ flexShrink: 0, textStyle: "body", color: tokens.color.text_muted })} aria-hidden="true"><span show={row.value === "figma"} class={`${icon("frame", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span><span show={row.value === "photoshop"} class={`${icon("image", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span><span show={row.value === "illustrator"} class={`${icon("pen-tool", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span><span show={row.value === "sketch"} class={`${icon("square-dashed", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span><span show={row.value === "framer"} class={`${icon("layers", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span><span show={row.value === "vscode"} class={`${icon("code", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span><span show={row.value === "xd"} class={`${icon("droplet", { size: "sm" })} ${ui({ display: "inline-block" })}`}></span></span>
            <span
              {...list.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            <span
              aria-hidden="true"
              {...list.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.primary }) })}
            ><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>
