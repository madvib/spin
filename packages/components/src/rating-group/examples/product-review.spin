<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const machine = ratingGroup({ value: "0", allowHalf: true });
</script>

<div
  class="mx-auto w-full max-w-sm rounded-lg border bg-surface"
  {...machine.getRootProps()}>
  <div class="border-b p-4">
    <strong>Product Review</strong>
    <p
      class="text-muted">Share your experience with this product</p>
  </div>
  <div class="flex flex-col gap-4 p-4">
    <div>
      <div class="mb-2 block type-caption-emphasized"
        {...machine.getLabelProps()}>Overall Rating</div>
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
      <div class="type-caption text-muted" show={machine.value > 0}>
        <span show={machine.value - machine.value % 1 === 1}>Poor</span>
        <span show={machine.value - machine.value % 1 === 2}>Fair</span>
        <span show={machine.value - machine.value % 1 === 3}>Good</span>
        <span show={machine.value - machine.value % 1 === 4}>Very Good</span>
        <span show={machine.value - machine.value % 1 === 5}>Excellent</span>
      </div>
    </div>
    <div>
      <label class="mb-2 block"
        for="rv-text">Your Review</label>
      <textarea
        class="w-full"
        id="rv-text" rows="3"
        placeholder="Share your thoughts about this product..."></textarea>
    </div>
  </div>
  <div class="border-t p-4">
    <button type="button" variant="primary" id="rv-submit">Submit Review</button>
    <p class="text-muted" id="rv-note"></p>
  </div>
</div>

<style>
[data-part="item"] {
  @apply grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all;
}

[data-part="item"][data-highlighted] {
  @apply scale-110 text-semantic-info;
}

[data-part="item"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
