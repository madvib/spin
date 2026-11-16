<script lang="ts">
import { slider } from "../slider.presentation.ts";

const machine = slider({
  value: [50],
  markers: [
    0,
    5,
    10,
    15,
    20,
    25,
    30,
    35,
    40,
    45,
    50,
    55,
    60,
    65,
    70,
    75,
    80,
    85,
    90,
    95,
    100,
  ],
});
</script>

<div class="mx-auto w-full max-w-md" {...machine.getRootProps()}>
  <div class="mb-4 type-code text-muted"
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
  <div class="relative mt-2 h-8" {...machine.getMarkerGroupProps()}>
    <template for={machine.getMarkers()} as={row} key={row}>
      <span
        class="absolute top-0 flex w-0 justify-center pt-4 type-caption text-muted"
        {...machine.getMarkerProps(row)}
      >
        <span
          class="absolute left-1/2 top-0 ml-0 h-2 w-[1px] bg-border-strong" data-state={row < (machine.value[0] ?? 0) ? "under-value" : "over-value"}
          aria-hidden="true" show={row % 10 === 0}></span>
        <span
          class="absolute left-1/2 top-0 ml-0 h-1 w-[1px] bg-border-strong" data-state={row < (machine.value[0] ?? 0) ? "under-value" : "over-value"}
          aria-hidden="true" show={row % 10 !== 0}></span>
        <span show={row % 10 === 0}>{row}</span>
      </span>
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

[data-part="marker"] [data-state="under-value"] {
  @apply bg-primary;
}
</style>
