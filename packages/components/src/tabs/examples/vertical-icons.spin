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
 <div {...s.List({ base: "flex shrink-0 flex-col border-l" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare flex items-center gap-3 border-l-2 border-solid px-3 py-2 text-left type-label transition-colors",
     selected: "border-primary",
     notSelected: "border-transparent text-muted",
    })}
   ><span class="i-lucide-house type-code" aria-hidden="true" show={row.value === "overview"}></span><span class="i-lucide-folder-open type-code" aria-hidden="true" show={row.value === "projects"}></span><span class="i-lucide-package type-code" aria-hidden="true" show={row.value === "packages"}></span><span>{row.label}</span></button>
  </template>
 </div>
 <div class="flex-1 rounded-lg border p-4">
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: "text-muted" })}>{row.content}</p>
  </template>
 </div>
</div>
