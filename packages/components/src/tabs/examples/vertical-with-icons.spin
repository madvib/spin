<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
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
 orientation: "vertical",
});
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, alignItems: "start", gap: tokens.spacing[4] }) })}>
 <div {...s.List({ base: ui({ display: "flex", flexShrink: 0, flexDirection: "column", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }) })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: `button-bare ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textAlign: "left", textStyle: "label", transitionProperty: "all" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >
    <span class={`i-lucide-house ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "overview"}></span>
    <span class={`i-lucide-folder-open ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "projects"}></span>
    <span class={`i-lucide-package ${ui({ textStyle: "code" })}`} aria-hidden="true"
     show={row.value === "packages"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <div class={ui({ flex: 1, borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4] })}>
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: ui({ color: tokens.color.text_muted }) })}>{row.content}</p>
  </template>
 </div>
</div>
