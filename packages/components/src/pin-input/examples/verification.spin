<script lang="ts">
import { pinInput } from "../pin-input.presentation.ts";

const s = pinInput({
  count: 6,
  otp: true,
  autoFocus: true,
  blurOnComplete: true,
});
</script>
<div {...s.Root({ base: "w-full text-center" })}>
  <div class="mb-4">
    <div class="type-lead">Verify your phone</div>
    <div
      class="type-body text-muted">We sent a verification code to <br /><span>+1 (555) 123-4567</span></div>
  </div>
  <div {...s.Control({ base: "mb-6 flex items-center justify-center gap-3" })}>
    <template for={s.getItems()} as={cell} key={cell}>
      <input {...s.Input(cell, {
        base: "w-10 text-center tabular-nums transition-colors duration-fast ease-decelerate",
        disabled: "cursor-not-allowed opacity-50",
      })} />
    </template>
  </div>
  <input {...s.HiddenInput()} />
  <div class="flex flex-col gap-2">
    <div class="type-body text-muted">Didn't receive the code?</div>
    <button type="button"
      class="bare text-primary transition-colors duration-fast ease-decelerate hover:text-primary">Resend code</button>
  </div>
</div>
