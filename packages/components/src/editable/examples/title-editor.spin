<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const s = editable({ value: "Q4 Architecture Roadmap" });
</script>

<div {...s.Root({ base: "w-full max-w-md" })}>
  <span {...s.Label({ base: "sr-only" })}>Document title</span>
  <div {...s.Area({ base: "rounded-lg border bg-surface-raised px-3 py-2" })}>
    <span show={!s.editing} {...s.Preview({ base: "block cursor-text type-heading hover:text-primary" })}>{s.valueText}</span>
    <input show={s.editing} {...s.Input({ base: "bare w-full" })} />
  </div>
</div>
