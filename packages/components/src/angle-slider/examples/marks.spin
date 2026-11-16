<script lang="ts">
import { angleSlider } from "../angle-slider.presentation.ts";

const machine = angleSlider({ value: "45", step: "10", ariaLabel: "Angle" });
</script>

<div class="mx-auto flex w-full max-w-[20rem] items-center justify-center"
  {...machine.getRootProps()}>
  <div
    class="relative flex h-[15rem] w-[15rem] items-center justify-center rounded-full border bg-surface-raised"
    {...machine.getControlProps()}
  >
    <span
      class="pointer-events-none absolute inset-y-0 left-1/2 w-[2px]"
      {...machine.getThumbProps({ needle: true })}
    >
      <span
        class="absolute inset-x-0 top-0 block h-[17%] rounded-full bg-primary"
        aria-hidden="true"></span>
    </span>
    <div class="pointer-events-none absolute inset-[1px]"
      {...machine.getMarkerGroupProps()}>
      <template for={machine.getMarkers()} as={row} key={row}>
        <span
          class="absolute inset-y-0 left-1/2 w-[2px]"
          {...machine.getMarkerProps({ value: row, diameter: true })}
        >
          <span
            class="absolute inset-x-0 top-[6%] block h-[11%] rounded-full"
            aria-hidden="true"></span>
        </span>
      </template>
    </div>
    <span class="flex flex-col items-center"
      {...machine.getValueTextProps()}>
      <span
        class="stat-value tabular-nums">{machine.value}°</span>
      <span class="type-caption text-muted">degrees</span>
    </span>
  </div>
  <input {...machine.getHiddenInputProps()} />
</div>

<style>
[data-part="marker"][data-state="over-value"] > span {
  @apply bg-border-strong;
}

[data-part="marker"][data-state="under-value"] > span {
  @apply bg-semantic-success;
}

[data-part="marker"][data-state="at-value"] > span {
  @apply bg-primary;
}
</style>
