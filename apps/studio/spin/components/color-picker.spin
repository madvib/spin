<script lang="ts">
import { colorPicker } from "@spinjs/components/color-picker";

const s = colorPicker({
  value: "#3b82f6",
  format: "hex",
});
</script>

<div {...s.Root({ base: "relative inline-flex shrink-0" })}>
  <button {...s.Trigger({ base: "bare inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border bg-surface px-2 hover:border-primary" })}>
    <span
      aria-hidden="true"
      {...s.Swatch({ value: s.valueAsString }, { base: "block h-4 w-4 shrink-0 rounded-sm border" })}
    ></span>
    <span>Pick color</span>
    <span class="i-lucide-pipette icon-sm text-muted" aria-hidden="true"></span>
    <span {...s.ValueText({ base: "sr-only" })}>{s.valueAsString}</span>
  </button>
  <div
    show={s.open}
    {...s.Positioner({
      base: "absolute left-0 top-full z-dropdown mt-1 origin-top transition duration-fast ease-decelerate",
      closed: "pointer-events-none invisible scale-95 opacity-0",
    })}
  >
    <div {...s.Content({ base: "w-60 rounded-lg border bg-surface-raised p-3 shadow-lg" })}>
      <div class="flex flex-col gap-3">
        <div {...s.Area({ base: "relative h-36 w-full rounded-md border" })}>
          <div {...s.AreaBackground({ base: "absolute inset-0 rounded-md" })}>
            <div
              class="absolute inset-0 rounded-md"
              style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"
            ></div>
            <div
              class="absolute inset-0 rounded-md"
              style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"
            ></div>
          </div>
          <div {...s.AreaThumb({ base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
        </div>
        <div {...s.ChannelSlider({ channel: "hue" }, { base: "flex items-center gap-2" })}>
          <span {...s.ChannelSliderLabel({ channel: "hue" }, { base: "w-10 type-caption text-muted" })}>Hue</span>
          <div {...s.ChannelSliderTrack({ channel: "hue" }, { base: "relative h-3 flex-1 rounded-full border" })}>
            <div {...s.ChannelSliderThumb({ channel: "hue" }, { base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <input {...s.ChannelInput({ channel: "hex" }, { base: "w-full" })} />
        </div>
        <input type="hidden" {...s.HiddenInput()} />
      </div>
    </div>
  </div>
</div>
