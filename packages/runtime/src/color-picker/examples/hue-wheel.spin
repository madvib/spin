<script lang="ts">
import { rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { colorPicker } from "@spinjs/spin/machines";

const picker = colorPicker({
  value: "#8b5cf6",
  inline: true,
});
</script>
<div {...picker.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(16), borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.sm }) })}>
  <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between" })}>
    <label {...picker.Label()}>Spectrum</label>
    <span {...picker.ValueText({ base: ui({ textStyle: "code", color: tokens.color.text_muted }) })}>{picker.valueAsString}</span>
  </div>
  <div {...picker.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }) })}>
    <div {...picker.Area({ base: ui({ position: "relative", height: tokens.spacing[36], width: "full", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
      <div {...picker.AreaBackground({ base: ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.lg }) })}>
        <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.lg })}
          style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"></div>
        <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.lg })}
          style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"></div>
      </div>
      <div {...picker.AreaThumb({ base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, boxShadow: tokens.shadow.lg }) })}></div>
    </div>
    <div {...picker.ChannelSlider({ channel: "hue" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span {...picker.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[10], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
      <div {...picker.ChannelSliderTrack({ channel: "hue" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
        <div {...picker.ChannelSliderThumb({ channel: "hue" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, boxShadow: tokens.shadow.lg }) })}></div>
      </div>
      <span {...picker.ChannelSliderValueText({ channel: "hue" }, { base: ui({ width: tokens.spacing[14], flexShrink: 0, textAlign: "right", textStyle: "code", color: tokens.color.text_muted }) })}>{picker.getChannelValue("hue")}</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
      <span {...picker.Swatch({ value: picker.valueAsString }, { base: ui({ height: tokens.spacing[7], width: tokens.spacing[7], flexShrink: 0, borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })} aria-hidden="true"></span>
      <input {...picker.ChannelInput({ channel: "hex" }, { base: ui({ minWidth: 0, flex: 1, width: "auto" }) })} />
    </div>
    <input type="hidden" {...picker.HiddenInput()} />
  </div>
</div>
