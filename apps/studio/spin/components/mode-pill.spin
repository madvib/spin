<script lang="ts">
import { modePicker } from "@spinjs/components/mode-picker";

const s = modePicker({ syncDocument: false, hideWhenSingle: false });
</script>

<span {...s.Root({ base: "inline-flex items-center" })}>
<button
  data-testid="mode-button"
  {...s.Trigger({ base: "bare inline-flex h-8 shrink-0 items-center gap-2 rounded-s-full border-0 px-3 text-muted transition-colors hover:bg-surface-sunken disabled:bg-transparent disabled:opacity-50" })}
>
  <span {...s.Icon({ base: "inline-flex h-4 w-4 items-center justify-center" })}>
    <span class="inline-block i-lucide-sun h-4 w-4" show={s.next === "light"}></span>
    <span class="inline-block i-lucide-moon h-4 w-4" show={s.next === "dark"}></span>
    <span class="inline-block i-lucide-monitor h-4 w-4" show={s.next === "system"}></span>
  </span>
  <span {...s.Label({ base: "hidden whitespace-nowrap capitalize type-caption sm:inline" })}>{s.singleMode ? s.resolvedMode : s.value}</span>
</button>
</span>
