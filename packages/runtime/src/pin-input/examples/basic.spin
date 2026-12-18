<script lang="ts">
import { tokens } from "@spinjs/theme/tokens";
import { field, label } from "@spinjs/spin/primitives";
import { cx, ui } from "@spinjs/spin";
import { pinInput } from "@spinjs/spin/machines";

const pin = pinInput({
  count: 4,
  placeholder: "○",
  otp: true,
});
</script>
<div {...pin.Root({ base: ui({ flex: 1 }) })}>
  <label {...pin.Label({
    base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
    disabled: ui({ opacity: 0.5 }),
  })}>Verification code</label>
  <div {...pin.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
    <template for={pin.getItems()} as={cell} key={cell}>
      <input {...pin.Input(cell, {
        base: cx(field({}), ui({ width: tokens.spacing[10], flexShrink: 1, minWidth: 0, paddingInline: tokens.spacing[1], textAlign: "center", fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })} />
    </template>
  </div>
  <input {...pin.HiddenInput()} />
</div>
