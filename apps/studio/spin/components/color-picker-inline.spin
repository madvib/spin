<script lang="ts">
import { colorPicker } from "@spinjs/components/color-picker";

const s = colorPicker({
  value: "#3b82f6",
  format: "hex",
  inline: true,
});
</script>

<div {...s.Root({ base: "w-full rounded-lg border bg-surface-raised p-4" })}>
  <div class="mb-3 flex items-center justify-between gap-2">
    <span {...s.Label()}><slot name="label">Colour</slot></span>
    <span {...s.ValueText({ base: "rounded-md border bg-surface px-2 py-1 type-code" })}>{s.valueAsString}</span>
  </div>
  <div {...s.Content({ base: "flex flex-col gap-3" })}>
    <div {...s.Area({ base: "relative h-40 w-full rounded-md border" })}>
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
      <span {...s.ChannelSliderLabel({ channel: "hue" }, { base: "w-12 type-caption text-muted" })}>Hue</span>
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
