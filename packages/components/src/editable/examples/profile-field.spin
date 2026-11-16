<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const machine = editable({ value: "Principal Systems Architect" });
</script>

<div class="w-full max-w-md rounded-lg border bg-surface-raised p-4" {...machine.getRootProps()}>
  <div class="flex items-center justify-between gap-2">
    <label class="uppercase" {...machine.getLabelProps()}>Role Title</label>
    <div class="flex items-center gap-1" {...machine.getControlProps()}>
      <button class="secondary icon s-sm" {...machine.getEditTriggerProps()}><span class="i-lucide-pencil type-caption" aria-hidden="true"></span></button>
      <button class="secondary icon s-sm" {...machine.getSubmitTriggerProps()}><span class="i-lucide-check type-caption" aria-hidden="true"></span></button>
      <button class="secondary icon s-sm" {...machine.getCancelTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
    </div>
  </div>
  <div class="mt-1 rounded-md border border-solid border-transparent" {...machine.getAreaProps()}>
    <span show={!machine.editing} class="block cursor-text py-1 type-body-emphasized" {...machine.getPreviewProps()}>{machine.valueText}</span>
    <input show={machine.editing} class="bare w-full py-1" {...machine.getInputProps()} />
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
