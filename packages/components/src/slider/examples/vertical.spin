<script lang="ts">
import { neg, outset, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { slider } from "../slider.presentation.ts";

const s = slider({ value: [50], orientation: "vertical" });
</script>

<div {...s.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.md, justifyContent: "center" }) })}>
  <div {...s.Control({ base: ui({ position: "relative", display: "flex", height: rem(16), width: tokens.spacing[4], touchAction: "none", flexDirection: "column", alignItems: "center", userSelect: "none" }) })}>
    <div {...s.Track({ base: ui({ position: "relative", width: tokens.spacing[2], flex: 1, overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken }) })}>
      <div {...s.Range({ base: ui({ position: "absolute", insetInline: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary }) })}></div>
    </div>
    <template for={s.getThumbIndexes()} as={row} key={row}>
      <span {...s.Thumb(row, {
        base: ui({ position: "absolute", left: "1/2", marginBottom: neg(tokens.spacing[2]), marginLeft: neg(tokens.spacing[2]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        dragging: ui({ scale: 1.1 }),
        disabled: ui({ opacity: 0.5 }),
      })}></span>
      <input {...s.HiddenInput(row)} />
    </template>
  </div>
</div>
