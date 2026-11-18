<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Click to edit inline note" });
</script>

<div {...s.Root({ base: "w-full max-w-md" })}>
  <label {...s.Label({ base: "mb-1 block" })}>Inline Note</label>
  <div {...s.Area({ base: "relative rounded-md border bg-surface-raised" })}>
    <span show={!s.editing} {...s.Preview({ base: "block min-w-0 cursor-text px-3 py-1 type-body hover:text-primary" })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: "bare w-full px-3 py-1" })} />
  </div>
</div>
