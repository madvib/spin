<script lang="ts">
import { ratingGroup } from "../rating-group.presentation.ts";

const machine = ratingGroup({ value: "3.5", allowHalf: true });
</script>

<div class="mx-auto w-full max-w-[20rem] text-center" {...machine.getRootProps()}>
  <div class="mb-1 type-lead" {...machine.getLabelProps()}>Product Rating</div>
  <div class="mb-4 type-body text-muted">How would you rate this product?</div>
  <div
    class="inline-flex items-center gap-1"
    {...machine.getControlProps()}
  >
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
  <div class="pt-2" show={machine.value > 0}>
    <div
      class="type-label">You rated this {machine.value} star<span show={machine.value !== 1}>s</span></div>
    <div class="type-caption text-muted"
      show={machine.value - machine.value % 1 === 1}>Poor</div>
    <div class="type-caption text-muted"
      show={machine.value - machine.value % 1 === 2}>Fair</div>
    <div class="type-caption text-muted"
      show={machine.value - machine.value % 1 === 3}>Good</div>
    <div class="type-caption text-muted"
      show={machine.value - machine.value % 1 === 4}>Very Good</div>
    <div class="type-caption text-muted"
      show={machine.value - machine.value % 1 === 5}>Excellent</div>
  </div>
</div>

<style>
[data-part="item"] {
  @apply grid h-8 w-8 cursor-pointer place-items-center rounded-md text-border-strong transition-all;
}

[data-part="item"][data-highlighted] {
  @apply scale-110 text-semantic-warning;
}

[data-part="item"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}

[data-part="item"][data-readonly] {
  @apply cursor-default;
}
</style>
