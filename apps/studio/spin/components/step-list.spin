<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { listbox } from "@spinjs/spin/machines";

const list = listbox({});
</script>
<div {...list.Content()}>
  <template for={list.getBlocks()} as={block} key={block.id}>
    <template for={list.getRows(block)} as={row} key={row.value}>
      <div {...list.Item(row, {
        base: ui({ display: "flex", minHeight: 0, width: "full", alignItems: "center", justifyContent: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: "transparent", backgroundColor: "transparent", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textAlign: "left", color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface_sunken } } }),
        highlighted: ui({ backgroundColor: tokens.color.surface_sunken }),
        selected: ui({ backgroundColor: tokens.color.surface_sunken }),
      })}>
        <span {...list.ItemText(row, { base: ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
        <span class={ui({ marginInlineStart: "auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "caption", color: tokens.color.text_muted })}>{row.value}</span>
      </div>
    </template>
  </template>
</div>
