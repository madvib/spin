<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { hide } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    {
      value: "tab1",
      label: "Charts",
      content: "Latency and error budgets for Deploy #4821.",
    },
    { value: "tab2", label: "Team", content: "Priya, Tomas, and the on-call rotation." },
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
 <div {...tabList.List({ base: ui({ marginBottom: tokens.spacing[4], display: "flex", width: "fit", maxWidth: "full", overflowX: "auto", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ display: "grid", height: tokens.spacing[10], width: tokens.spacing[10], placeItems: "center", borderRadius: tokens.radius.md, transitionProperty: "all" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   ><span class={`${icon("chart-bar", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row.value === "tab1"}></span><span class={`${icon("users", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row.value === "tab2"}></span><span class={`${icon("settings", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true" show={row.value === "tab3"}></span><span class={hide()}>{row.label}</span></button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <p {...tabList.Content(row, { base: ui({ textAlign: "center", color: tokens.color.text_muted }) })}>{row.content}</p>
 </template>
</div>
