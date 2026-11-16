<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const machine = fileUpload({ multiple: true, maxFiles: 10 });
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div
    class={["flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-surface-raised px-6 py-8 text-center transition-colors duration-fast ease-decelerate", { "border-primary bg-surface": machine.dragging, "ring-2 ring-border-strong": machine.focused, "cursor-not-allowed opacity-50": machine.disabled }]}
    {...machine.getDropzoneProps()}
  >
    <span class="i-lucide-folder-up icon-lg text-primary" aria-hidden="true"></span>
    <span class="type-label" {...machine.getLabelProps()}>Drag and drop project archives</span>
    <span class="type-caption text-muted">ZIP, TAR, or source bundles up to 10 files</span>
  </div>

  <input {...machine.getHiddenInputProps()} />

  <div class="mt-3 flex flex-col gap-2" {...machine.getItemGroupProps()}>
    <template for={machine.getAcceptedRows()} as={row} key={row.value}>
      <div class="flex items-center justify-between gap-2 rounded-md border bg-surface px-3 py-2" {...machine.getItemProps(row)}>
        <span class="i-lucide-file-archive shrink-0 text-muted" aria-hidden="true"></span>
        <span class="min-w-0 flex-1 truncate type-body-emphasized" {...machine.getItemNameProps(row)}>{row.value}</span>
        <span class="shrink-0 type-caption text-muted tabular-nums">{machine.getItemSizeText(row)}</span>
        <button class="ghost icon s-sm" {...machine.getItemDeleteTriggerProps(row)}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>

<style>
[data-part="dropzone"][data-dragging] {
  @apply border-primary bg-surface;
}

[data-part="dropzone"][data-focus] {
  @apply ring-2 ring-border-strong;
}

[data-part="dropzone"][data-disabled] {
  @apply cursor-not-allowed opacity-50;
}
</style>
