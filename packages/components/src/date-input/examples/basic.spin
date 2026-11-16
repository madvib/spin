<script lang="ts">
import { dateInput } from "../date-input.presentation.ts";

const machine = dateInput({});
</script>

<div class="w-fit max-w-full" {...machine.getRootProps()}>
  <label class="block transition-opacity duration-fast ease-decelerate" {...machine.getLabelProps()}>Date</label>
  <div class="flex h-7 items-center gap-1 rounded-md border bg-surface px-2 type-body shadow-sm transition-colors duration-fast ease-decelerate" {...machine.getControlProps()}>
    <template for={machine.getSegments()} as={row} key={row.index}>
      <span
        class="rounded-sm px-1 tabular-nums outline-none transition-colors duration-fast ease-decelerate"
        {...machine.getSegmentProps(row.fieldIndex)}
      >{row.text}</span>
    </template>
  </div>
  <input {...machine.getHiddenInputProps()} />
</div>

<style>
[data-part="label"][data-disabled] {
  @apply opacity-50;
}

[data-part="segment"][data-state="placeholder"] {
  @apply text-muted;
}

[data-part="segment"][data-state="separator"] {
  @apply px-0 select-none text-muted;
}

[data-part="segment"][data-state="active"] {
  @apply bg-primary text-on-primary;
}

[data-part="segment"][data-state="placeholder"] {
  @apply text-muted;
}

[data-part="segment"][data-state="separator"] {
  @apply px-0 select-none text-muted;
}
</style>
