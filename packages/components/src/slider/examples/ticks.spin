<script lang="ts">
import { slider } from "../slider.presentation.ts";

const s = slider({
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

<div {...s.Root({ base: "mx-auto w-full max-w-md" })}>
  <div {...s.ValueText({
    base: "mb-4 type-code text-muted",
    focused: "text-primary",
  })}>{s.valueText}</div>
  <div {...s.Control({ base: "relative flex h-4 w-full touch-none items-center select-none" })}>
    <div {...s.Track({ base: "relative h-2 w-full overflow-hidden rounded-full bg-surface-sunken" })}>
      <div {...s.Range({ base: "absolute inset-y-0 rounded-full bg-primary" })}></div>
    </div>
    <template for={s.getThumbIndexes()} as={row} key={row}>
      <span {...s.Thumb(row, {
        base: "bare absolute top-1/2 -mt-2 -ml-2 h-4 w-4 rounded-full border-2 border-solid border-primary bg-surface",
        focused: "ring-2 ring-border-strong",
        dragging: "scale-110",
        disabled: "opacity-50",
      })}></span>
      <input {...s.HiddenInput(row)} />
    </template>
  </div>
  <div {...s.MarkerGroup({ base: "relative mt-2 h-8" })}>
    <template for={s.getMarkers()} as={row} key={row}>
      <span {...s.Marker(row, { base: "absolute top-0 flex w-0 justify-center pt-4 type-caption text-muted" })}>
        <span
          class={["absolute left-1/2 top-0 ml-0 h-2 w-[1px] bg-border-strong", { "bg-primary": row < (s.value[0] ?? 0) }]}
          aria-hidden="true" show={row % 10 === 0}></span>
        <span
          class={["absolute left-1/2 top-0 ml-0 h-1 w-[1px] bg-border-strong", { "bg-primary": row < (s.value[0] ?? 0) }]}
          aria-hidden="true" show={row % 10 !== 0}></span>
        <span show={row % 10 === 0}>{row}</span>
      </span>
    </template>
  </div>
</div>
