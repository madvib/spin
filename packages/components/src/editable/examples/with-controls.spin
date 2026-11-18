<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Release v0.1.0 candidate" });
</script>

<div {...s.Root({ base: "w-full max-w-md" })}>
  <label {...s.Label({ base: "block" })}>Release Tag</label>
  <div class="flex items-center gap-2">
    <div {...s.Area({ base: "min-w-0 flex-1 rounded-md border bg-surface-raised" })}>
      <span show={!s.editing} {...s.Preview({ base: "block truncate cursor-text px-3 py-1 type-body" })}>{s.valueText}</span>
      <input show={s.editing} {...s.Input({ base: "bare w-full px-3 py-1" })} />
    </div>
    <div {...s.Control({ base: "flex shrink-0 items-center gap-1" })}>
      <button {...s.EditTrigger({ base: "secondary s-sm inline-flex", edit: "hidden" })}>Edit</button>
      <button {...s.SubmitTrigger({ base: "s-sm inline-flex", preview: "hidden" })}>Save</button>
      <button {...s.CancelTrigger({ base: "secondary s-sm inline-flex", preview: "hidden" })}>Cancel</button>
    </div>
  </div>
</div>
