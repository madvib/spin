<script lang="ts">
import { pinInput } from "../pin-input.presentation.ts";

const machine = pinInput({
  count: 5,
  placeholder: "*",
});
</script>
<div class="w-full" {...machine.getRootProps()}>
  <label
    class="block transition-opacity duration-fast ease-decelerate"
    {...machine.getLabelProps()}>Enter access code</label>
  <div class="flex items-center gap-2" {...machine.getControlProps()}>
    <template for={machine.getItems()} as={cell} key={cell}>
      <input
        class="w-10 text-center tabular-nums transition-colors duration-fast ease-decelerate"
        {...machine.getInputProps(cell)}
      />
    </template>
  </div>
  <input {...machine.getHiddenInputProps()} />
  <p
    class="text-muted">Uses asterisk (*) as placeholder instead of default circle</p>
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="input"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
