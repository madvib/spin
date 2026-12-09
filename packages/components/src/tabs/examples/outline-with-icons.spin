<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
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

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...s.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", width: "fit", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[1] }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `${button({ tone: "bare" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[1], textStyle: "label", transitionProperty: "colors" })}`,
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
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
