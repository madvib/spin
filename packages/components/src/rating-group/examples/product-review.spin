<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const s = ratingGroup({ value: "0", allowHalf: true });
</script>

<div {...s.Root({ base: "mx-auto w-full max-w-sm rounded-lg border bg-surface" })}>
  <div class="border-b p-4">
    <strong>Product Review</strong>
    <p
      class="text-muted">Share your experience with this product</p>
  </div>
  <div class="flex flex-col gap-4 p-4">
    <div>
      <div {...s.Label({ base: "mb-2 block type-caption-emphasized" })}>Overall Rating</div>
      <div {...s.Control({ base: "inline-flex" })}>
        <template for={s.getItems()} as={row} key={row}>
          <span {...s.Item(row, {
            base: "bare grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all",
            highlighted: "scale-110 text-semantic-info",
            disabled: "cursor-not-allowed opacity-50",
          })}>
            <span class="relative"
              aria-hidden="true">★︎<span class="absolute inset-y-0 right-0 w-1/2 overflow-hidden" show={s.getItemState(row).half}><span class="absolute top-0 right-0 text-border-strong">★︎</span></span></span>
          </span>
        </template>
      </div>
      <input {...s.HiddenInput()} />
      <div class="type-caption text-muted" show={s.value > 0}>
        <span show={s.value - s.value % 1 === 1}>Poor</span>
        <span show={s.value - s.value % 1 === 2}>Fair</span>
        <span show={s.value - s.value % 1 === 3}>Good</span>
        <span show={s.value - s.value % 1 === 4}>Very Good</span>
        <span show={s.value - s.value % 1 === 5}>Excellent</span>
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
    <button type="button" class="primary" id="rv-submit">Submit Review</button>
    <p class="text-muted" id="rv-note"></p>
  </div>
</div>
