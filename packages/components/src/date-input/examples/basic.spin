<script lang="ts">
import { outset, ui } from "@spinjs/components/styles";
import { label } from "@spinjs/components/primitives";
import { tokens } from "spin/tokens";
import { dateInput } from "../date-input.presentation.ts";

const s = dateInput({});
</script>

<div {...s.Root({ base: ui({ width: "fit", maxWidth: "full" }) })}>
  <label {...s.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Date</label>
  <div {...s.Control({
    base: ui({ display: "flex", height: tokens.spacing[7], alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], textStyle: "body", boxShadow: tokens.shadow.sm, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
  })}>
    <template for={s.getSegments()} as={row} key={row.index}>
      <span {...s.Segment(row.fieldIndex, {
        base: ui({ borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[1], fontVariantNumeric: "tabular-nums", outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: "transparent", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { focusVisible: { outlineColor: "transparent", outlineOffset: tokens.spacing[0] } } }),
        placeholder: ui({ color: tokens.color.text_muted }),
        separator: ui({ paddingInline: 0, userSelect: "none", color: tokens.color.text_muted }),
        active: ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
      })}>{row.text}</span>
    </template>
  </div>
  <input {...s.HiddenInput()} />
</div>
