<script lang="ts">
import { label } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { pinInput } from "@spinjs/spin/machines";

const pin = pinInput({
  count: 6,
  otp: true,
});
</script>
<div {...pin.Root({ base: ui({ flex: 1 }) })}>
  <label {...pin.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Two-factor authentication code</label>
  <div {...pin.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <template for={pin.getItems()} as={cell} key={cell}>
      <input {...pin.Input(cell, {
        base: ui({ width: tokens.spacing[10], flexShrink: 1, minWidth: 0, paddingInline: tokens.spacing[1], textAlign: "center", fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })} />
      <span show={cell === 2} class={ui({ textStyle: "body", color: tokens.color.text_muted })}>-</span>
    </template>
  </div>
  <input {...pin.HiddenInput()} />
  <p
    class={ui({ color: tokens.color.text_muted })}>Enter the 6-digit code from your authenticator app</p>
</div>
