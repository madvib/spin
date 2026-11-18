<script lang="ts">
import { tabs } from "../tabs.presentation.ts";

const s = tabs({
 items: [
  {
   value: "account",
   label: "Account",
   content: "Priya Raman, workspace owner.",
  },
  {
   value: "tokens",
   label: "API Tokens",
   content: "checkout-api ships with two live tokens.",
  },
  {
   value: "sessions",
   label: "Sessions",
   content: "Three sessions, one from Berlin.",
  },
 ],
 defaultValue: "account",
 orientation: "vertical",
});
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-md items-start gap-4" })}>
 <div {...s.List({ base: "flex shrink-0 flex-col border-l" })}>
  <template for={s.items} as={row} key={row.value}>
   <button
    {...s.Trigger(row, {
     base: "bare border-l-2 border-solid px-4 py-2 text-left type-label transition-colors",
     selected: "border-primary",
     notSelected: "border-transparent text-muted",
    })}
   >{row.label}</button>
  </template>
 </div>
 <div class="flex-1 rounded-lg border bg-surface p-4">
  <template for={s.items} as={row} key={row.value}>
   <p {...s.Content(row, { base: "text-muted" })}>{row.content}</p>
  </template>
 </div>
</div>
