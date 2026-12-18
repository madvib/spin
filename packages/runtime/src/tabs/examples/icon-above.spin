<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";

import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "overview",
      label: "Overview",
      content: "Fleet health at a glance.",
    },
    {
      value: "projects",
      label: "Projects",
      content: "checkout-api and its preview deploys.",
    },
    {
      value: "packages",
      label: "Packages",
      content: "Canary channel and pinned versions.",
    },
  ],
  defaultValue: "overview",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ position: "relative", marginBottom: tokens.spacing[4], display: "flex", width: "fit", maxWidth: "full", overflowX: "auto", gap: tokens.spacing[6], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2], borderBottomWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "caption-emphasized", transitionProperty: "colors" })}`,
     selected: ui({ borderColor: tokens.color.primary }),
     notSelected: ui({ borderColor: "transparent", color: tokens.color.text_muted }),
    })}
   >
    <span class={`${icon("house", { size: "sm" })} ${ui({ width: tokens.spacing[4], height: tokens.spacing[4], textStyle: "body" })}`} aria-hidden="true"
     show={row.value === "overview"}></span>
    <span class={`${icon("folder-open", { size: "sm" })} ${ui({ width: tokens.spacing[4], height: tokens.spacing[4], textStyle: "body" })}`} aria-hidden="true"
     show={row.value === "projects"}></span>
    <span class={`${icon("package", { size: "sm" })} ${ui({ width: tokens.spacing[4], height: tokens.spacing[4], textStyle: "body" })}`} aria-hidden="true"
     show={row.value === "packages"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
