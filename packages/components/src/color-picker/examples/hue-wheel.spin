<script lang="ts">
import { colorPicker } from "../color-picker.presentation.ts";

const s = colorPicker({
  value: "#8b5cf6",
  inline: true,
});
</script>
<div {...s.Root({ base: "mx-auto w-full max-w-[16rem] rounded-lg border bg-surface-raised p-4 shadow-sm" })}>
  <div class="mb-3 flex items-center justify-between">
    <label {...s.Label()}>Spectrum</label>
    <span {...s.ValueText({ base: "type-code text-muted" })}>{s.valueAsString}</span>
  </div>
  <div {...s.Content({ base: "flex flex-col gap-3" })}>
    <div {...s.Area({ base: "relative h-36 w-full rounded-lg border" })}>
      <div {...s.AreaBackground({ base: "absolute inset-0 rounded-lg" })}>
        <div class="absolute inset-0 rounded-lg"
          style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"></div>
        <div class="absolute inset-0 rounded-lg"
          style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"></div>
      </div>
      <div {...s.AreaThumb({ base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
    </div>
    <div {...s.ChannelSlider({ channel: "hue" }, { base: "flex items-center gap-2" })}>
      <span {...s.ChannelSliderLabel({ channel: "hue" }, { base: "w-10 type-caption text-muted" })}>Hue</span>
      <div {...s.ChannelSliderTrack({ channel: "hue" }, { base: "relative h-3 flex-1 rounded-full border" })}>
        <div {...s.ChannelSliderThumb({ channel: "hue" }, { base: "absolute h-4 w-4 rounded-full border-2 border-solid border-on-primary shadow-lg" })}></div>
      </div>
      <span {...s.ChannelSliderValueText({ channel: "hue" }, { base: "w-14 shrink-0 text-right type-code text-muted" })}>{s.getChannelValue("hue")}</span>
    </div>
    <div class="flex items-center gap-2">
      <span {...s.Swatch({ value: s.valueAsString }, { base: "h-7 w-7 shrink-0 rounded-md border" })} aria-hidden="true"></span>
      <input {...s.ChannelInput({ channel: "hex" }, { base: "min-w-0 flex-1" })} />
    </div>
    <input type="hidden" {...s.HiddenInput()} />
  </div>
</div>
