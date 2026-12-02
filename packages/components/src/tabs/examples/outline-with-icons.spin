<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "inbox",
   label: "Inbox",
   content: "Deploy notifications and mentions.",
  },
  {
   value: "drafts",
   label: "Drafts",
   content: "Unfinished incident notes.",
  },
  {
   value: "sent",
   label: "Sent",
   content: "Shipped changelogs and receipts.",
  },
 ],
 defaultValue: "inbox",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md flex-col items-center" })}>
 <div {...s.List({ base: "mb-4 flex w-fit rounded-lg border p-1" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare flex items-center gap-2 rounded-md px-4 py-1 type-label transition-colors",
     selected: "bg-surface",
     notSelected: "text-muted",
    })}
   >
    <span class="i-lucide-inbox type-code" aria-hidden="true"
     show={row.value === "inbox"}></span>
    <span class="i-lucide-file-text type-code" aria-hidden="true"
     show={row.value === "drafts"}></span>
    <span class="i-lucide-send type-code" aria-hidden="true"
     show={row.value === "sent"}></span>
    <span>{row.label}</span>
   </button>
  </template>
 </div>
 <template for={s.items} as={row} key={row.value}>
  <p {...s.Content(row, { base: "text-center text-muted" })}>{row.content}</p>
 </template>
</div>
