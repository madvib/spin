<script lang="ts">
import { linearGradient, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { colorPicker } from "@spinjs/spin/machines";

const picker = colorPicker({
  value: "#3b82f6",
  format: "hex",
  inline: true,
});
</script>

<div {...picker.Root({ base: ui({ width: "full", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] }) })}>
  <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
    <span {...picker.Label()}><slot name="label">Colour</slot></span>
    <span {...picker.ValueText({ base: ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "code" }) })}>{picker.valueAsString}</span>
  </div>
  <div {...picker.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }) })}>
    <div {...picker.Area({ base: ui({ position: "relative", height: tokens.spacing[40], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
      <div {...picker.AreaBackground({ base: ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md }) })}>
        <div
          class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md, backgroundImage: linearGradient("to right", [tokens.color.white], ["transparent"]) })}
        ></div>
        <div
          class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md, backgroundImage: linearGradient("to top", [tokens.color.black], ["transparent"]) })}
        ></div>
      </div>
      <div {...picker.AreaThumb({ base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg }) })}></div>
    </div>
    <div {...picker.ChannelSlider({ channel: "hue" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <span {...picker.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[12], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
      <div {...picker.ChannelSliderTrack({ channel: "hue" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
        <div {...picker.ChannelSliderThumb({ channel: "hue" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg }) })}></div>
      </div>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
      <input {...picker.ChannelInput({ channel: "hex" }, { base: ui({ width: "full" }) })} />
    </div>
    <input type="hidden" {...picker.HiddenInput()} />
  </div>
</div>
