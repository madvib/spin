<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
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

<div {...s.Root({ base: "mx-auto w-full max-w-md" })}>
 <div {...s.List({ base: "flex gap-1 border-b px-2" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare relative flex items-center gap-2 rounded-ss-md rounded-se-md border border-b-0 border-solid px-4 py-2 type-label transition-colors",
     selected: "border bg-surface",
     notSelected: "border-transparent text-muted",
    })}
   >
    <span class="i-lucide-user type-code" aria-hidden="true"
     show={row.value === "profile"}></span>
    <span class="i-lucide-credit-card type-code" aria-hidden="true"
     show={row.value === "billing"}></span>
    <span class="i-lucide-bell type-code" aria-hidden="true"
     show={row.value === "notifications"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <div class="rounded-lg border border-t-0 border-solid border bg-surface p-4">
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: "text-muted" })}>{row.content}</p>
  </template>
 </div>
</div>
