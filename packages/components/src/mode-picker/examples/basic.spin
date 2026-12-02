<script lang="ts">
import { modePicker } from "../mode-picker.presentation.ts";

const s = modePicker({ defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: "bare inline-flex h-8 w-8 items-center justify-center rounded-md border bg-surface p-0 transition-colors hover:bg-surface-raised",
    disabled: "opacity-50 cursor-not-allowed",
  })}
>
  <span {...s.Icon({ base: "inline-flex h-4 w-4 items-center justify-center" })}>
    <span class="inline-block i-lucide-sun icon-sm" show={s.singleMode ? s.resolvedMode === "light" : s.next === "light"}></span>
    <span class="inline-block i-lucide-moon icon-sm" show={s.singleMode ? s.resolvedMode === "dark" : s.next === "dark"}></span>
    <span class="inline-block i-lucide-monitor icon-sm" show={!s.singleMode && s.next === "system"}></span>
  </span>
  <span class="sr-only">{s.label}</span>
</button>
