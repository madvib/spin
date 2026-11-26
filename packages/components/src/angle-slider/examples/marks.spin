<script lang="ts">
import { angleSlider } from "../angle-slider.presentation.ts";

const s = angleSlider({ value: "45", step: "10", ariaLabel: "Angle" });
</script>

<div {...s.Root({ base: "mx-auto flex w-full max-w-[20rem] items-center justify-center" })}>
  <div {...s.Control({ base: "relative flex h-[15rem] w-[15rem] items-center justify-center rounded-full border bg-surface-raised" })}>
    <span {...s.Thumb({ needle: true }, { base: "pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2", disabled: "opacity-50" })}>
      <span
        class="absolute inset-x-0 top-0 block h-[17%] rounded-full bg-primary"
        aria-hidden="true"></span>
    </span>
    <div {...s.MarkerGroup({ base: "pointer-events-none absolute inset-[1px]" })}>
      <template for={s.getMarkers()} as={row} key={row}>
        <span {...s.Marker({ value: row, diameter: true }, { base: "absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2" })}>
          <span {...s.MarkerTick(row, {
            base: "absolute inset-x-0 top-[6%] block h-[11%] rounded-full",
            overValue: "bg-border-strong",
            underValue: "bg-semantic-success",
            atValue: "bg-primary",
          })}></span>
        </span>
      </template>
    </div>
    <span {...s.ValueText({ base: "flex flex-col items-center" })}>
      <span
        class="stat-value tabular-nums">{s.value}°</span>
      <span class="type-caption text-muted">degrees</span>
    </span>
  </div>
  <input {...s.HiddenInput()} />
</div>
