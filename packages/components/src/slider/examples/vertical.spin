<script lang="ts">
import { slider } from "../slider.presentation.ts";

const machine = slider({ value: [50], orientation: "vertical" });
</script>

<div class="mx-auto flex w-full max-w-md justify-center"
  {...machine.getRootProps()}>
  <div
    class="relative flex h-[16rem] w-4 touch-none flex-col items-center select-none"
    {...machine.getControlProps()}
  >
    <div
      class="relative w-2 flex-1 overflow-hidden rounded-full bg-surface-sunken"
      {...machine.getTrackProps()}
    >
      <div
        class="absolute inset-x-0 rounded-full bg-primary"
        {...machine.getRangeProps()}
      ></div>
    </div>
    <template for={machine.getThumbIndexes()} as={row} key={row}>
      <span
        class="absolute left-1/2 -mb-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface"
        {...machine.getThumbProps(row)}
      ></span>
      <input {...machine.getHiddenInputProps(row)} />
    </template>
  </div>
</div>

<style>
[data-part="thumb"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="thumb"][data-dragging] {
  @apply scale-110;
}

[data-part="thumb"][data-disabled] {
  @apply opacity-50;
}
</style>
