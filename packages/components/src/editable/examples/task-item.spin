<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const machine = editable({ value: "Finalize statechart transition audit" });
</script>

<div class="flex w-full max-w-md items-center gap-3 rounded-lg border bg-surface-raised px-3 py-2" {...machine.getRootProps()}>
  <span class="i-lucide-check-circle-2 shrink-0 text-primary" aria-hidden="true"></span>
  <span class="sr-only" {...machine.getLabelProps()}>Task</span>
  <div class="min-w-0 flex-1" {...machine.getAreaProps()}>
    <span show={!machine.editing} class="block truncate cursor-text type-body" {...machine.getPreviewProps()}>{machine.valueText}</span>
    <input show={machine.editing} class="bare w-full" {...machine.getInputProps()} />
  </div>
  <div class="flex shrink-0 items-center gap-1" {...machine.getControlProps()}>
    <button class="secondary icon s-sm" {...machine.getEditTriggerProps()}><span class="i-lucide-pencil type-caption" aria-hidden="true"></span></button>
    <button class="secondary icon s-sm" {...machine.getSubmitTriggerProps()}><span class="i-lucide-check type-caption" aria-hidden="true"></span></button>
    <button class="secondary icon s-sm" {...machine.getCancelTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
  </div>
</div>

<style>
[data-part="edit"] {
  @apply inline-flex;
}

[data-part="edit"][data-state="edit"] {
  @apply hidden;
}

[data-part="submit"] {
  @apply inline-flex;
}

[data-part="submit"][data-state="preview"] {
  @apply hidden;
}

[data-part="cancel"] {
  @apply inline-flex;
}

[data-part="cancel"][data-state="preview"] {
  @apply hidden;
}
</style>
