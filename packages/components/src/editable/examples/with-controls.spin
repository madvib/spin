<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const machine = editable({ value: "Release v0.1.0 candidate" });
</script>

<div class="w-full max-w-md" {...machine.getRootProps()}>
  <label class="block" {...machine.getLabelProps()}>Release Tag</label>
  <div class="flex items-center gap-2">
    <div class="min-w-0 flex-1 rounded-md border bg-surface-raised" {...machine.getAreaProps()}>
      <span show={!machine.editing} class="block truncate cursor-text px-3 py-1 type-body" {...machine.getPreviewProps()}>{machine.valueText}</span>
      <input show={machine.editing} class="bare w-full px-3 py-1" {...machine.getInputProps()} />
    </div>
    <div class="flex shrink-0 items-center gap-1" {...machine.getControlProps()}>
      <button class="secondary s-sm" {...machine.getEditTriggerProps()}>Edit</button>
      <button class="s-sm" {...machine.getSubmitTriggerProps()}>Save</button>
      <button class="secondary s-sm" {...machine.getCancelTriggerProps()}>Cancel</button>
    </div>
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
