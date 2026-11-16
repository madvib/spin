<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const machine = ratingGroup({ value: "0", allowHalf: true });
</script>

<div
  class="mx-auto w-full max-w-sm rounded-lg border bg-surface"
  {...machine.getRootProps()}>
  <div class="flex items-center gap-3 border-b p-4">
    <div
      class="grid h-14 w-10 place-items-center rounded-md bg-primary text-on-primary text-on-primary"
      aria-hidden="true">▶</div>
    <div>
      <strong>The Great Adventure</strong>
      <p class="text-muted">Action • Adventure • 2024</p>
    </div>
  </div>
  <div class="flex flex-col gap-4 p-4">
    <div>
      <div class="mb-2 block type-caption-emphasized"
        {...machine.getLabelProps()}>Rate this movie</div>
      <div class="inline-flex" {...machine.getControlProps()}>
        <template for={machine.getItems()} as={row} key={row}>
          <span
            class="bare"
            {...machine.getItemProps(row)}
          >
            <span class="relative"
              aria-hidden="true">★︎<span class="absolute inset-y-0 right-0 w-1/2 overflow-hidden" show={machine.getItemState(row).half}><span class="absolute top-0 right-0 text-border-strong">★︎</span></span></span>
          </span>
        </template>
      </div>
      <input {...machine.getHiddenInputProps()} />
      <p class="text-muted"
        show={machine.value > 0}>You rated this {machine.value} out of 5 stars</p>
    </div>
    <div class="flex gap-2">
      <button type="button" variant="primary"
        id="rt-trailer">Watch Trailer</button>
      <button type="button" id="rt-list">Add to List</button>
    </div>
    <p class="text-muted" id="rt-note"></p>
  </div>
</div>

<style>
[data-part="item"] {
  @apply grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all;
}

[data-part="item"][data-highlighted] {
  @apply scale-110 text-primary;
}

[data-part="item"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
