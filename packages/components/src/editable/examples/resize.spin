<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Short text", placeholder: "Type a longer message…", autoResize: true });
</script>

<div {...s.Root({ base: "w-fit max-w-full" })}>
  <div class="mb-1 flex items-center gap-2">
    <span class="i-lucide-align-left text-muted" aria-hidden="true"></span>
    <label {...s.Label({ base: "transition-colors duration-fast ease-decelerate" })}>Short text</label>
  </div>

  <div {...s.Area({ base: "relative grid rounded-md border bg-surface-raised transition-shadow duration-fast ease-decelerate" })}>
    <span {...s.Preview({
      base: "col-start-1 row-start-1 block min-w-0 cursor-text px-2 py-1 type-body transition-colors duration-fast ease-decelerate hover:text-primary",
      edit: "invisible",
    })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: "bare col-start-1 row-start-1 min-w-0 bg-transparent px-2 py-1 outline-none transition-colors duration-fast ease-decelerate placeholder:text-muted" })} />
  </div>

  <p class="text-muted">Click to edit • The field grows as you type</p>
</div>
