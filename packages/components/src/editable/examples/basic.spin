<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const machine = editable({ value: "Ada Lovelace" });
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div class="mb-1 flex items-center justify-between gap-2">
    <label
      class="transition-colors duration-fast ease-decelerate"
      {...machine.getLabelProps()}
    >Display name</label>
  </div>

  <div
    class="relative rounded-md border bg-surface-raised transition-shadow duration-fast ease-decelerate"
    {...machine.getAreaProps()}
  >
    <span show={!machine.editing}
      class="block min-w-0 cursor-text px-2 py-1 type-body transition-colors duration-fast ease-decelerate hover:text-primary"
      {...machine.getPreviewProps()}
    >{machine.valueText}</span>
    <input show={machine.editing}
      class="bare w-full px-2 py-1 transition-colors duration-fast ease-decelerate placeholder:text-muted"
      {...machine.getInputProps()}
    />
  </div>

  <div class="mt-2 flex items-center gap-1" {...machine.getControlProps()}>
    <button
      class="secondary icon s-sm"
      {...machine.getEditTriggerProps()}
    ><span class="i-lucide-pencil type-caption" aria-hidden="true"></span></button>
    <button
      class="secondary icon s-sm"
      {...machine.getSubmitTriggerProps()}
    ><span class="i-lucide-check type-caption" aria-hidden="true"></span></button>
    <button
      class="secondary icon s-sm"
      {...machine.getCancelTriggerProps()}
    ><span class="i-lucide-x type-caption" aria-hidden="true"></span></button>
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
