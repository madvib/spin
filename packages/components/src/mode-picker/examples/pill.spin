<script lang="ts">
import { modePicker } from "../mode-picker.presentation.ts";

const s = modePicker({ defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: "bare inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 transition-colors hover:bg-surface-raised",
    disabled: "opacity-50 cursor-not-allowed",
  })}
>
  <span {...s.Icon({ base: "inline-flex h-4 w-4 items-center justify-center" })}>
    <span class="inline-block i-lucide-sun h-4 w-4" show={s.singleMode ? s.resolvedMode === "light" : s.value === "light"}></span>
    <span class="inline-block i-lucide-moon h-4 w-4" show={s.singleMode ? s.resolvedMode === "dark" : s.value === "dark"}></span>
    <span class="inline-block i-lucide-monitor h-4 w-4" show={!s.singleMode && s.value === "system"}></span>
  </span>
  <span {...s.Label()}>{s.singleMode ? s.resolvedMode : s.value}</span>
</button>
