<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    { value: "tab1", label: "Inbox", content: "Deploy notifications and mentions." },
    { value: "tab2", label: "Drafts", content: "Unfinished incident notes." },
    { value: "tab3", label: "Sent", content: "Shipped changelogs and receipts." },
  ],
  defaultValue: "tab1",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", width: "fit", maxWidth: "full", overflowX: "auto", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ backgroundColor: tokens.color.surface }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
