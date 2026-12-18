<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { rem, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { colorPicker } from "@spinjs/spin/machines";

const picker = colorPicker({
  value: "#3b82f6",
  inline: true,
});
</script>
<div {...picker.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(16), borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], boxShadow: tokens.shadow.sm }) })}>
  <div class={ui({ marginBottom: tokens.spacing[3], display: "flex", alignItems: "center", justifyContent: "between" })}>
    <label {...picker.Label()}>Brand Swatches</label>
    <span {...picker.ValueText({ base: ui({ textStyle: "code", color: tokens.color.text_muted }) })}>{picker.valueAsString}</span>
  </div>
  <div {...picker.Content({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] }) })}>
    <div {...picker.Area({ base: ui({ position: "relative", height: tokens.spacing[36], width: "full", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
      <div {...picker.AreaBackground({ base: ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md }) })}>
        <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md })}
          style="background-image: linear-gradient(to right, #fff, rgba(255, 255, 255, 0))"></div>
        <div class={ui({ position: "absolute", inset: 0, borderRadius: tokens.radius.md })}
          style="background-image: linear-gradient(to top, #000, rgba(0, 0, 0, 0))"></div>
      </div>
      <div {...picker.AreaThumb({ base: ui({ position: "absolute", height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, boxShadow: tokens.shadow.lg }) })}></div>
    </div>
    <div {...picker.SwatchGroup({ base: ui({ display: "grid", gridTemplateColumns: 6, gap: tokens.spacing[2] }) })}>
      <button {...picker.SwatchTrigger({ value: "#ef4444" }, { base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[6], width: tokens.spacing[6], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}` })}></button>
      <button {...picker.SwatchTrigger({ value: "#f59e0b" }, { base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[6], width: tokens.spacing[6], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}` })}></button>
      <button {...picker.SwatchTrigger({ value: "#10b981" }, { base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[6], width: tokens.spacing[6], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}` })}></button>
      <button {...picker.SwatchTrigger({ value: "#3b82f6" }, { base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[6], width: tokens.spacing[6], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}` })}></button>
      <button {...picker.SwatchTrigger({ value: "#8b5cf6" }, { base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[6], width: tokens.spacing[6], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}` })}></button>
      <button {...picker.SwatchTrigger({ value: "#ec4899" }, { base: `${button({ tone: "bare" })} ${ui({ height: tokens.spacing[6], width: tokens.spacing[6], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}` })}></button>
    </div>
    <input type="hidden" {...picker.HiddenInput()} />
  </div>
</div>
