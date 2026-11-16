<script lang="ts">
import { modePicker } from "../mode-picker.presentation.ts";

const machine = modePicker({ defaultValue: "system" });
</script>

<button
  class="bare inline-flex h-8 w-8 items-center justify-center rounded-md border bg-surface p-0 transition-colors hover:bg-surface-raised"
  {...machine.getTriggerProps()}
>
  <span class="inline-flex h-4 w-4 items-center justify-center" {...machine.getIconProps()}>
    <span class="inline-block i-lucide-sun icon-sm" show={machine.singleMode ? machine.resolvedMode === "light" : machine.next === "light"}></span>
    <span class="inline-block i-lucide-moon icon-sm" show={machine.singleMode ? machine.resolvedMode === "dark" : machine.next === "dark"}></span>
    <span class="inline-block i-lucide-monitor icon-sm" show={!machine.singleMode && machine.next === "system"}></span>
  </span>
  <span class="sr-only">{machine.label}</span>
</button>

<style>
[data-part="trigger"][data-disabled] {
  @apply opacity-50 cursor-not-allowed;
}
</style>
