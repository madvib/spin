<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const s = ratingGroup({ value: "3.5", allowHalf: true });
</script>

<div {...s.Root({ base: "mx-auto w-full max-w-[20rem] text-center" })}>
  <div {...s.Label({ base: "mb-1 type-lead" })}>Product Rating</div>
  <div class="mb-4 type-body text-muted">How would you rate this product?</div>
  <div {...s.Control({ base: "inline-flex items-center gap-1" })}>
    <template for={s.getItems()} as={row} key={row}>
      <span {...s.Item(row, {
        base: "bare grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all",
        highlighted: "scale-110 text-semantic-warning",
        disabled: "cursor-not-allowed opacity-50",
        readonly: "cursor-default",
      })}>
        <span class="relative"
          aria-hidden="true">★︎<span class="absolute inset-y-0 right-0 w-1/2 overflow-hidden" show={s.getItemState(row).half}><span class="absolute top-0 right-0 text-border-strong">★︎</span></span></span>
      </span>
    </template>
  </div>
  <input {...s.HiddenInput()} />
  <div class="pt-2" show={s.value > 0}>
    <div
      class="type-label">You rated this {s.value} star<span show={s.value !== 1}>s</span></div>
    <div class="type-caption text-muted"
      show={s.value - s.value % 1 === 1}>Poor</div>
    <div class="type-caption text-muted"
      show={s.value - s.value % 1 === 2}>Fair</div>
    <div class="type-caption text-muted"
      show={s.value - s.value % 1 === 3}>Good</div>
    <div class="type-caption text-muted"
      show={s.value - s.value % 1 === 4}>Very Good</div>
    <div class="type-caption text-muted"
      show={s.value - s.value % 1 === 5}>Excellent</div>
  </div>
</div>
