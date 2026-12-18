<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";

import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "inbox",
      label: "Inbox",
      content: "Deploy notifications and mentions.",
    },
    {
      value: "drafts",
      label: "Drafts",
      content: "Unfinished incident notes.",
    },
    {
      value: "sent",
      label: "Sent",
      content: "Shipped changelogs and receipts.",
    },
  ],
  defaultValue: "inbox",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", width: "fit", maxWidth: "full", overflowX: "auto", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[1] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[1], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ backgroundColor: tokens.color.surface }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >
    <span class={`${icon("inbox", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "inbox"}></span>
    <span class={`${icon("file-text", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "drafts"}></span>
    <span class={`${icon("send", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "sent"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
