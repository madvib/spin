<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const s = ratingGroup({ value: "0", allowHalf: true });
</script>

<div {...s.Root({ base: "mx-auto w-full max-w-sm rounded-lg border bg-surface" })}>
  <div class="flex items-center gap-3 border-b p-4">
    <div
      class="grid h-14 w-10 place-items-center rounded-md bg-primary text-on-primary"
      aria-hidden="true">▶</div>
    <div>
      <strong>The Great Adventure</strong>
      <p class="text-muted">Action • Adventure • 2024</p>
    </div>
  </div>
  <div class="flex flex-col gap-4 p-4">
    <div>
      <div {...s.Label({ base: "mb-2 block type-caption-emphasized" })}>Rate this movie</div>
      <div {...s.Control({ base: "inline-flex" })}>
        <template for={s.getItems()} as={row} key={row}>
          <span {...s.Item(row, {
            base: "bare grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all",
            highlighted: "scale-110 text-primary",
            disabled: "cursor-not-allowed opacity-50",
          })}>
            <span class="relative"
              aria-hidden="true">★︎<span class="absolute inset-y-0 right-0 w-1/2 overflow-hidden" show={s.getItemState(row).half}><span class="absolute top-0 right-0 text-border-strong">★︎</span></span></span>
          </span>
        </template>
      </div>
      <input {...s.HiddenInput()} />
      <p class="text-muted"
        show={s.value > 0}>You rated this {s.value} out of 5 stars</p>
    </div>
    <div class="flex gap-2">
      <button type="button" class="primary"
        id="rt-trailer">Watch Trailer</button>
      <button type="button" id="rt-list">Add to List</button>
    </div>
    <p class="text-muted" id="rt-note"></p>
  </div>
</div>
