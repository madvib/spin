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
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "relative mb-4 flex w-fit gap-6 border-b" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare flex flex-col items-center gap-2 border-b-2 border-solid px-3 py-2 type-caption-emphasized transition-colors",
     selected: "border-primary",
     notSelected: "border-transparent text-muted",
    })}
   >
    <span class="i-lucide-house type-body" aria-hidden="true"
     show={row.value === "overview"}></span>
    <span class="i-lucide-folder-open type-body" aria-hidden="true"
     show={row.value === "projects"}></span>
    <span class="i-lucide-package type-body" aria-hidden="true"
     show={row.value === "packages"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
