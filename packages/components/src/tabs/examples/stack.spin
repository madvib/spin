<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  { value: "tab1", label: "Profile", content: "Priya Raman, on-call this week." },
  { value: "tab2", label: "Billing", content: "Seats, usage, and invoices." },
  { value: "tab3", label: "Privacy", content: "Audit log retention and SSO." },
 ],
 defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "mb-3 flex w-full justify-center gap-1 border-b px-2" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare rounded-ss-md rounded-se-md border border-b-0 border-solid px-6 py-2 type-label transition-colors",
     selected: "border bg-surface",
     notSelected: "border-transparent text-muted",
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
