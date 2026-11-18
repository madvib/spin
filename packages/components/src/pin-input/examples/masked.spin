<script lang="ts">
import { pinInput } from "../pin-input.presentation.ts";

const s = pinInput({
  count: 4,
  mask: true,
});
</script>
<div {...s.Root({ base: "w-full" })}>
  <label {...s.Label({
    base: "block transition-opacity duration-fast ease-decelerate",
    disabled: "opacity-50",
  })}>Enter secure PIN</label>
  <div {...s.Control({ base: "flex items-center gap-2" })}>
    <template for={s.getItems()} as={cell} key={cell}>
      <input {...s.Input(cell, {
        base: "w-10 text-center tabular-nums transition-colors duration-fast ease-decelerate",
        disabled: "cursor-not-allowed opacity-50",
      })} />
    </template>
  </div>
  <input {...s.HiddenInput()} />
  <p class="text-muted">Your PIN will be masked for security</p>
</div>
