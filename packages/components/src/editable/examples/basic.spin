<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Ada Lovelace" });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label {...s.Label({ base: "transition-colors duration-fast ease-decelerate" })}>Display name</label>
  </div>

  <div {...s.Area({ base: "relative rounded-md border bg-surface-raised transition-shadow duration-fast ease-decelerate" })}>
    <span show={!s.editing} {...s.Preview({
      base: "block min-w-0 cursor-text px-2 py-1 type-body transition-colors duration-fast ease-decelerate hover:text-primary",
    })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({
      base: "bare w-full px-2 py-1 transition-colors duration-fast ease-decelerate placeholder:text-muted",
    })} />
  </div>

  <div {...s.Control({ base: "mt-2 flex items-center gap-1" })}>
    <button {...s.EditTrigger({
      base: "secondary icon s-sm inline-flex",
      edit: "hidden",
    })}><span class="i-lucide-pencil type-caption" aria-hidden="true"></span></button>
    <button {...s.SubmitTrigger({
      base: "secondary icon s-sm inline-flex",
      preview: "hidden",
    })}><span class="i-lucide-check type-caption" aria-hidden="true"></span></button>
    <button {...s.CancelTrigger({
      base: "secondary icon s-sm inline-flex",
      preview: "hidden",
    })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
  </div>
</div>
