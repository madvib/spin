<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const s = ratingGroup({ value: "4", count: 5 });
</script>

<div {...s.Root({ base: "mx-auto w-full max-w-sm rounded-lg border bg-surface-raised p-4 shadow-sm" })}>
  <div class="mb-3 flex items-center justify-between">
    <div>
      <strong {...s.Label()}>Support Quality</strong>
      <p class="text-muted">How was your recent support interaction?</p>
    </div>
    <span
      class="rounded-full bg-surface px-3 py-1 type-code">{s.value} / {s.count}</span>
  </div>
  <div {...s.Control({ base: "inline-flex gap-1" })}>
    <template for={s.getItems()} as={row} key={row}>
      <span {...s.Item(row, {
        base: "bare grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all",
        highlighted: "scale-110 text-semantic-info",
        disabled: "cursor-not-allowed opacity-50",
      })}>
        <span class="relative" aria-hidden="true">★︎</span>
      </span>
    </template>
  </div>
  <input {...s.HiddenInput()} />
</div>
