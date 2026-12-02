<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Principal Systems Architect" });
</script>

<div {...s.Root({ base: "w-full max-w-md rounded-lg border bg-surface-raised p-4" })}>
  <div class="flex items-center justify-between gap-2">
    <label {...s.Label({ base: "uppercase" })}>Role Title</label>
    <div {...s.Control({ base: "flex items-center gap-1" })}>
      <button {...s.EditTrigger({ base: "secondary icon s-sm inline-flex", edit: "hidden" })}><span class="i-lucide-pencil type-caption" aria-hidden="true"></span></button>
      <button {...s.SubmitTrigger({ base: "secondary icon s-sm inline-flex", preview: "hidden" })}><span class="i-lucide-check type-caption" aria-hidden="true"></span></button>
      <button {...s.CancelTrigger({ base: "secondary icon s-sm inline-flex", preview: "hidden" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
    </div>
  </div>
  <div {...s.Area({ base: "mt-1 rounded-md border border-solid border-transparent" })}>
    <span show={!s.editing} {...s.Preview({ base: "block cursor-text py-1 type-body-emphasized" })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: "bare w-full py-1" })} />
  </div>
</div>
