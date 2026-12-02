<script lang="ts">
import { angleSlider } from "../angle-slider.presentation.ts";

const s = angleSlider({ value: "121", ariaLabel: "Angle" });
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-[20rem] flex-col items-center gap-4" })}>
  <div {...s.Control({ base: "relative flex h-[15rem] w-[15rem] items-center justify-center" })}>
    <svg class="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 200 200"
      aria-hidden="true">
      <circle cx="100" cy="100" r="80" class="fill-none stroke-surface-sunken"
        stroke-width="20" />
      <circle cx="100" cy="100" r="80" class="fill-none stroke-primary"
        stroke-width="20" stroke-linecap="round"
        stroke-dasharray={502.65}
        stroke-dashoffset={502.65 * (1 - s.value / 360)} />
    </svg>
    <span {...s.Thumb({
      base: "absolute h-[1.75rem] w-[1.75rem] -translate-1/2 rounded-full border-2 border-solid border-primary bg-surface",
      disabled: "opacity-50",
    })}></span>
    <span {...s.ValueText({ base: "flex flex-col items-center" })}>
      <span
        class="stat-value tabular-nums">{s.value}°</span>
      <span class="type-caption text-muted">degrees</span>
    </span>
  </div>
  <input {...s.HiddenInput()} />
</div>
