<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Double-click me to edit", placeholder: "Double-click to edit…", activationMode: "dblclick" });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div class="mb-1 flex items-center gap-2">
    <span class="i-lucide-mouse-pointer-2 text-muted" aria-hidden="true"></span>
    <label {...s.Label({ base: "transition-colors duration-fast ease-decelerate" })}>Double-click me to edit</label>
  </div>

  <div {...s.Area({ base: "relative rounded-md border bg-surface-raised transition-shadow duration-fast ease-decelerate" })}>
    <span show={!s.editing} {...s.Preview({ base: "block min-w-0 cursor-text px-2 py-1 type-body transition-colors duration-fast ease-decelerate hover:text-primary" })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: "bare w-full px-2 py-1 transition-colors duration-fast ease-decelerate placeholder:text-muted" })} />
  </div>

  <p class="text-muted">Double-click the text above to start editing</p>
</div>
