<script lang="ts">
import { modePicker } from "@spinjs/components/mode-picker";

const s = modePicker({ syncDocument: false, hideWhenSingle: false });
</script>

<span {...s.Root()}>
<button
  data-testid="mode-button"
  {...s.Trigger({ base: "bare inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface" })}
>
  <span {...s.Icon({ base: "inline-flex h-4 w-4 items-center justify-center" })}>
    <span class="inline-block i-lucide-sun h-4 w-4" show={s.next === "light"}></span>
    <span class="inline-block i-lucide-moon h-4 w-4" show={s.next === "dark"}></span>
    <span class="inline-block i-lucide-monitor h-4 w-4" show={s.next === "system"}></span>
  </span>
  <span class="sr-only">{s.label}</span>
</button>
</span>
