<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "tab1",
      label: "Overview",
      content: "Fleet health at a glance.",
    },
    {
      value: "tab2",
      label: "Deployments",
      content: "Deploy #4821 is live on checkout-api.",
    },
    {
      value: "tab3",
      label: "Settings",
      content: "Workspace preferences and API tokens.",
    },
  ],
  defaultValue: "tab1",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", maxWidth: "full", overflowX: "auto", gap: tokens.spacing[4], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ position: "relative", marginBottom: 0, borderBottomWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[2], textStyle: "label", transitionProperty: "colors" })}`,
     selected: ui({ borderColor: tokens.color.primary }),
     notSelected: ui({ borderColor: "transparent", color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
