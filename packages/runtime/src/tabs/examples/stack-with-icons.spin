<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";

import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "profile",
      label: "Profile",
      content: "Priya Raman, on-call this week.",
    },
    {
      value: "billing",
      label: "Billing",
      content: "Seats, usage, and invoices.",
    },
    {
      value: "notifications",
      label: "Notifications",
      content: "Deploy #4821 pages Tomas first.",
    },
  ],
  defaultValue: "profile",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.md }) })}>
 <div {...tabList.List({ base: ui({ display: "flex", maxWidth: "full", overflowX: "auto", gap: tokens.spacing[1], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ position: "relative", display: "flex", alignItems: "center", gap: tokens.spacing[2], borderStartStartRadius: tokens.radius.md, borderStartEndRadius: tokens.radius.md, borderWidth: tokens.border.width, borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }),
     notSelected: ui({ borderColor: "transparent", color: tokens.color.text_muted }),
    })}
   >
    <span class={`${icon("user", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "profile"}></span>
    <span class={`${icon("credit-card", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "billing"}></span>
    <span class={`${icon("bell", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "notifications"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <div class={ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <template for={tabList.items} as={row} key={row.value}>
   <p {...tabList.Content(row, { base: ui({ color: tokens.color.text_muted }) })}>{row.content}</p>
  </template>
 </div>
</div>
