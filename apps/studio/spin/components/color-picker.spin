<script lang="ts">
import { icon } from "studio-ui/icons";
import { inset, linearGradient, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { colorPicker } from "@spinjs/spin/machines";

export const picker = colorPicker({
  value: "#3b82f6",
  format: "hex",
});
</script>

<div {...picker.Root({ base: ui({ position: "relative", display: "inline-flex", flexShrink: 0 }) })}>
  <button {...picker.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], cursor: "pointer", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], states: { hover: { borderColor: tokens.color.primary } } })}` })}>
    <span
      aria-hidden="true"
      {...picker.Swatch({ value: picker.valueAsString }, { base: ui({ display: "block", height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0, borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}
    ></span>
    <span>Pick color</span>
    <span class={`${icon("pipette", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
    <span {...picker.ValueText({ base: ui({ position: "absolute", width: 1, height: 1, overflow: "hidden", whiteSpace: "nowrap", clipPath: inset(pct(50)) }) })}>{picker.valueAsString}</span>
  </button>
  <div
    show={picker.open}
    {...picker.Positioner({
      base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], transformOrigin: "top", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}
  >
    <div {...picker.Content({ base: ui({ width: tokens.spacing[60], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg }) })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
        <div {...picker.Area({ base: ui({ position: "relative", height: tokens.spacing[36], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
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
          <span {...picker.ChannelSliderLabel({ channel: "hue" }, { base: ui({ width: tokens.spacing[10], textStyle: "caption", color: tokens.color.text_muted }) })}>Hue</span>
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
  </div>
</div>
