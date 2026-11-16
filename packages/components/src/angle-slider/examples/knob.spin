<script lang="ts">
import { angleSlider } from "../angle-slider.presentation.ts";

const machine = angleSlider({ value: "121", ariaLabel: "Angle" });
</script>

<div class="mx-auto flex w-full max-w-[20rem] flex-col items-center gap-4"
  {...machine.getRootProps()}>
  <div
    class="relative flex h-[15rem] w-[15rem] items-center justify-center"
    {...machine.getControlProps()}
  >
    <svg class="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 200 200"
      aria-hidden="true">
      <circle cx="100" cy="100" r="80" class="fill-none stroke-surface-sunken"
        stroke-width="20" />
      <circle cx="100" cy="100" r="80" class="fill-none stroke-primary"
        stroke-width="20" stroke-linecap="round"
        stroke-dasharray={502.65}
        stroke-dashoffset={502.65 * (1 - machine.value / 360)} />
    </svg>
    <span
      class="absolute h-[1.75rem] w-[1.75rem] -translate-1/2 rounded-full border-2 border-solid border-primary bg-surface"
      {...machine.getThumbProps()}
    ></span>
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
[data-part="thumb"][data-disabled] {
  @apply opacity-50;
}
</style>
