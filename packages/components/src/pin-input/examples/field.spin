<script lang="ts">
import { label } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { pinInput } from "../pin-input.presentation.ts";

const s = pinInput({
  count: 4,
  invalid: false,
});
</script>
<div {...s.Root({ base: ui({ flex: 1 }) })}>
  <label {...s.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Enter PIN</label>
  <div {...s.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <template for={s.getItems()} as={cell} key={cell}>
      <input {...s.Input(cell, {
        base: ui({ width: tokens.spacing[10], flexShrink: 1, minWidth: 0, paddingInline: tokens.spacing[1], textAlign: "center", fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })} />
    </template>
  </div>
  <input {...s.HiddenInput()} />
  <p class={ui({ color: tokens.color.text_muted })}>Enter a 4-digit PIN (don't use 1234)</p>
  <p class={ui({ color: tokens.color.semantic.error })}
    show={s.valueAsString === "1234"}>This PIN is too common. Please choose a different one.</p>
</div>
