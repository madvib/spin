<script lang="ts">
import { pinInput } from "../pin-input.presentation.ts";

const machine = pinInput({
  count: 6,
  otp: true,
  autoFocus: true,
  blurOnComplete: true,
});
</script>
<div class="w-full text-center" {...machine.getRootProps()}>
  <div class="mb-4">
    <div class="type-lead">Verify your phone</div>
    <div
      class="type-body text-muted">We sent a verification code to <br /><span>+1 (555) 123-4567</span></div>
  </div>
  <div class="mb-6 flex items-center justify-center gap-3"
    {...machine.getControlProps()}>
    <template for={machine.getItems()} as={cell} key={cell}>
      <input
        class="w-10 text-center tabular-nums transition-colors duration-fast ease-decelerate"
        {...machine.getInputProps(cell)}
      />
    </template>
  </div>
  <input {...machine.getHiddenInputProps()} />
  <div class="flex flex-col gap-2">
    <div class="type-body text-muted">Didn't receive the code?</div>
    <button type="button"
      class="bare text-primary transition-colors duration-fast ease-decelerate hover:text-primary">Resend code</button>
  </div>
</div>

<style>
[data-part="input"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
