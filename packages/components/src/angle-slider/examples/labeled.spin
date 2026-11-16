<script lang="ts">
import { angleSlider } from "../angle-slider.presentation.ts";

const machine = angleSlider({ value: "121" });
</script>

<div class="mx-auto flex w-full max-w-[20rem] flex-col items-center justify-center"
  {...machine.getRootProps()}>
  <label class="mb-2" {...machine.getLabelProps()}>Angle</label>
  <div class="relative p-8">
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      <span
        class="absolute -translate-1/2 type-code text-muted left-[50%] top-[5.3%]">0°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[81.6%] top-[18.4%]">45°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[94.7%] top-[50%]">90°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[81.6%] top-[81.6%]">135°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[50%] top-[94.7%]">180°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[18.4%] top-[81.6%]">225°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[5.3%] top-[50%]">270°</span>
      <span
        class="absolute -translate-1/2 type-code text-muted left-[18.4%] top-[18.4%]">315°</span>
    </div>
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
