<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { pinInput } from "../pin-input.presentation.ts";

const s = pinInput({
  count: 6,
  otp: true,
  blurOnComplete: true,
});
</script>
<div {...s.Root({ base: ui({ flex: 1, textAlign: "center" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[4] })}>
    <div class={ui({ textStyle: "lead" })}>Verify your phone</div>
    <div
      class={ui({ textStyle: "body", color: tokens.color.text_muted })}>We sent a verification code to <br /><span>+1 (555) 123-4567</span></div>
  </div>
  <div {...s.Control({ base: ui({ marginBottom: tokens.spacing[6], display: "flex", alignItems: "center", justifyContent: "center", gap: tokens.spacing[3] }) })}>
    <template for={s.getItems()} as={cell} key={cell}>
      <input {...s.Input(cell, {
        base: ui({ width: tokens.spacing[10], flexShrink: 1, minWidth: 0, paddingInline: tokens.spacing[1], textAlign: "center", fontVariantNumeric: "tabular-nums", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
      })} />
    </template>
  </div>
  <input {...s.HiddenInput()} />
  <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
    <div class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Didn't receive the code?</div>
    <button type="button"
      class={`${button({ tone: "bare" })} ${ui({ color: tokens.color.primary, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { color: tokens.color.primary } } })}`}>Resend code</button>
  </div>
</div>
