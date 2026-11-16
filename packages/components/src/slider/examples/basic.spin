<script lang="ts">
import { slider } from "../slider.presentation.ts";

const machine = slider({ value: [50] });
</script>

<div class="mx-auto w-full max-w-md" {...machine.getRootProps()}>
  <div
    class="mb-4 type-code text-muted"
    {...machine.getValueTextProps()}>{machine.valueText}</div>
  <div
    class="relative flex h-4 w-full touch-none items-center select-none"
    {...machine.getControlProps()}
  >
    <div
      class="relative h-2 w-full overflow-hidden rounded-full bg-surface-sunken"
      {...machine.getTrackProps()}
    >
      <div
        class="absolute inset-y-0 rounded-full bg-primary"
        {...machine.getRangeProps()}
      ></div>
    </div>
    <template for={machine.getThumbIndexes()} as={row} key={row}>
      <span
        class="bare absolute top-1/2 -mt-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface"
        {...machine.getThumbProps(row)}
      ></span>
      <input {...machine.getHiddenInputProps(row)} />
    </template>
  </div>
</div>

<style>
[data-part="value-text"][data-focus] {
  @apply text-primary;
}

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
