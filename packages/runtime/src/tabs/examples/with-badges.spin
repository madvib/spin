<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "tasks",
      label: "Tasks",
      content: "Eight open, two blocking Deploy #4821.",
      badge: "8",
    },
    {
      value: "messages",
      label: "Messages",
      content: "Tomas asked about the canary graph.",
      badge: "5",
    },
    {
      value: "alerts",
      label: "Alerts",
      content: "Two firing, both on checkout-api.",
      badge: "2",
    },
  ],
  defaultValue: "tasks",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, flexDirection: "column", alignItems: "center" }) })}>
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", maxWidth: "full", overflowX: "auto", gap: tokens.spacing[2] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[3], textStyle: "label", transitionProperty: "all" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   ><span class={`${ui({ display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], placeItems: "center", borderRadius: tokens.radius.full, textStyle: "caption-emphasized" })}`} aria-hidden="true">{row.badge}</span><span>{row.label}</span></button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
