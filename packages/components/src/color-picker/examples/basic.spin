<!-- reconstructed from the canonical element -->
<script lang="ts">
import { icon } from "spin/icons";
import { button, field } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { colorPicker } from "../color-picker.presentation.ts";

const s = colorPicker({
  value: "#3b82f6",
  disabled: false,
  name: "",
});
</script>
<div {...s.Root({ base: ui({ width: "full" }) })}>
  <label {...s.Label({
    base: ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
  })}>Color</label>

  <div {...s.Control({ base: ui({ position: "relative", display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <button {...s.Trigger({
      base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "grid", height: tokens.spacing[7], width: tokens.spacing[10], placeItems: "center" })}`,
      disabled: ui({ cursor: "not-allowed", opacity: 0.6 }),
    })}><span {...s.Swatch({ value: s.valueAsString }, { base: ui({ height: tokens.spacing[4], width: tokens.spacing[8], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })} aria-hidden="true"></span></button>
    <span {...s.ValueText({ base: ui({ textStyle: "code", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>{s.valueAsString}</span>
    <button {...s.EyeDropperTrigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, display: "grid", height: tokens.spacing[7], width: tokens.spacing[7], placeItems: "center" })}` })}><span class={`${icon("pipette", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span></button>
    <div {...s.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: "full", maxWidth: rem(16), transformOrigin: "top", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg, transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}>
      <div {...s.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }) })}>
        <div {...s.Area({ base: ui({ position: "relative", height: tokens.spacing[40], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
          <div {...s.AreaBackground({ base: ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md }) })}>
            <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md })}
              style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"
            ></div>
            <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md })}
              style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"
            ></div>
          </div>
          <div {...s.AreaThumb({ base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}></div>
        </div>
        <div {...s.ChannelSlider({ channel: "hue" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
          <span {...s.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[12], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
          <div {...s.ChannelSliderTrack({ channel: "hue" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
            <div {...s.ChannelSliderThumb({ channel: "hue" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg }) })}></div>
          </div>
          <span {...s.ChannelSliderValueText({ channel: "hue" }, { base: ui({ width: tokens.spacing[14], flexShrink: 0, textAlign: "right", textStyle: "code", color: tokens.color.text_muted }) })}>{s.getChannelValue("hue")}</span>
        </div>
        <div {...s.ChannelSlider({ channel: "alpha" }, { base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
          <span {...s.ChannelSliderLabel({ channel: "alpha" }, { base: ui({ width: tokens.spacing[12], textStyle: "caption", color: tokens.color.text_muted }) })}>Alpha</span>
          <div {...s.ChannelSliderTrack({ channel: "alpha" }, { base: ui({ position: "relative", height: tokens.spacing[3], flex: 1, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
            <div {...s.ChannelSliderThumb({ channel: "alpha" }, { base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.on_primary, boxShadow: tokens.shadow.lg }) })}></div>
          </div>
          <span {...s.ChannelSliderValueText({ channel: "alpha" }, { base: ui({ width: tokens.spacing[14], flexShrink: 0, textAlign: "right", textStyle: "code", color: tokens.color.text_muted }) })}>{s.getChannelValue("alpha")}</span>
        </div>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          <input {...s.ChannelInput({ channel: "hex" }, { base: `${field({})} ${ui({ minWidth: 0, flex: 1 })}` })} />
          <select {...s.FormatSelect({ base: ui({ height: tokens.spacing[7] }) })}>
            <option value="hex">hex</option>
            <option value="rgb">rgb</option>
            <option value="hsl">hsl</option>
            <option value="hsb">hsb</option>
          </select>
        </div>
        <input type="hidden" {...s.HiddenInput()} />
      </div>
    </div>
  </div>
</div>
