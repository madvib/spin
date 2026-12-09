<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { neg, outset, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { slider } from "../slider.presentation.ts";

const s = slider({ value: [50] });
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: tokens.breakpoint.md }) })}>
  <div {...s.ValueText({
    base: ui({ marginBottom: tokens.spacing[4], textStyle: "code", color: tokens.color.text_muted }),
    focused: ui({ color: tokens.color.primary }),
  })}>{s.valueText}</div>
  <div {...s.Control({ base: ui({ position: "relative", display: "flex", height: tokens.spacing[4], width: "full", touchAction: "none", alignItems: "center", userSelect: "none" }) })}>
    <div {...s.Track({ base: ui({ position: "relative", height: tokens.spacing[2], width: "full", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
      <div {...s.Range({ base: ui({ position: "absolute", insetBlock: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
    </div>
    <template for={s.getThumbIndexes()} as={row} key={row}>
      <span {...s.Thumb(row, {
        base: `${button({ tone: "bare" })} ${ui({ position: "absolute", top: "1/2", marginTop: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface })}`,
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        dragging: ui({ scale: 1.1 }),
        disabled: ui({ opacity: 0.5 }),
      })}></span>
      <input {...s.HiddenInput(row)} />
    </template>
  </div>
</div>
