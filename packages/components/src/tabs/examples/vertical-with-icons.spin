<script lang="ts">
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

<div {...s.Root({ base: "mx-auto flex w-full max-w-md items-start gap-4" })}>
 <div {...s.List({ base: "flex shrink-0 flex-col gap-1 rounded-lg bg-surface-raised p-1" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare flex items-center gap-2 rounded-md px-3 py-2 text-left type-label transition-all",
     selected: "bg-surface shadow-sm",
     notSelected: "text-muted",
    })}
   >
    <span class="i-lucide-house type-code" aria-hidden="true"
     show={row.value === "overview"}></span>
    <span class="i-lucide-folder-open type-code" aria-hidden="true"
     show={row.value === "projects"}></span>
    <span class="i-lucide-package type-code" aria-hidden="true"
     show={row.value === "packages"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <div class="flex-1 rounded-lg border bg-surface p-4">
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: "text-muted" })}>{row.content}</p>
  </template>
 </div>
</div>
