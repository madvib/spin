<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Finalize statechart transition audit" });
</script>

<div {...s.Root({ base: "flex w-full max-w-md items-center gap-3 rounded-lg border bg-surface-raised px-3 py-2" })}>
  <span class="i-lucide-check-circle-2 shrink-0 text-primary" aria-hidden="true"></span>
  <span {...s.Label({ base: "sr-only" })}>Task</span>
  <div {...s.Area({ base: "min-w-0 flex-1" })}>
    <span show={!s.editing} {...s.Preview({ base: "block truncate cursor-text type-body" })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: "bare w-full" })} />
  </div>
  <div {...s.Control({ base: "flex shrink-0 items-center gap-1" })}>
    <button {...s.EditTrigger({ base: "secondary icon s-sm inline-flex", edit: "hidden" })}><span class="i-lucide-pencil type-caption" aria-hidden="true"></span></button>
    <button {...s.SubmitTrigger({ base: "secondary icon s-sm inline-flex", preview: "hidden" })}><span class="i-lucide-check type-caption" aria-hidden="true"></span></button>
    <button {...s.CancelTrigger({ base: "secondary icon s-sm inline-flex", preview: "hidden" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
  </div>
</div>
