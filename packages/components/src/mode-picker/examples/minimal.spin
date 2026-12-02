<script lang="ts">
import { modePicker } from "../mode-picker.presentation.ts";

const s = modePicker({ hideWhenSingle: true, defaultValue: "system" });
</script>

<button
  {...s.Trigger({
    base: "bare inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface",
    disabled: "opacity-50 cursor-not-allowed",
  })}
>
  <span {...s.Icon({ base: "inline-flex h-4 w-4 items-center justify-center" })}>
    <span class="inline-block i-lucide-sun h-4 w-4" show={s.singleMode ? s.resolvedMode === "light" : s.next === "light"}></span>
    <span class="inline-block i-lucide-moon h-4 w-4" show={s.singleMode ? s.resolvedMode === "dark" : s.next === "dark"}></span>
    <span class="inline-block i-lucide-monitor h-4 w-4" show={!s.singleMode && s.next === "system"}></span>
  </span>
  <span class="sr-only">{s.label}</span>
</button>
