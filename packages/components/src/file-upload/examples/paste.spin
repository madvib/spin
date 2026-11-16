<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const machine = fileUpload({ multiple: true });
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div
    class={["flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-surface px-4 py-6 text-center transition-colors duration-fast ease-decelerate", { "border-primary bg-surface-raised": machine.dragging, "ring-2 ring-border-strong": machine.focused }]}
    {...machine.getDropzoneProps()}
  >
    <span class="i-lucide-clipboard-paste text-muted" aria-hidden="true"></span>
    <span class="type-label" {...machine.getLabelProps()}>Click or paste clipboard files</span>
    <span class="type-caption text-muted">Screenshots and copied attachments</span>
  </div>

  <input {...machine.getHiddenInputProps()} />

  <div class="mt-2 flex flex-col gap-1" {...machine.getItemGroupProps()}>
    <template for={machine.getAcceptedRows()} as={row} key={row.value}>
      <div class="flex items-center justify-between gap-2 rounded-md border bg-surface-raised px-3 py-1" {...machine.getItemProps(row)}>
        <span class="min-w-0 flex-1 truncate type-body" {...machine.getItemNameProps(row)}>{row.value}</span>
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
  @apply border-primary bg-surface-raised;
}

[data-part="dropzone"][data-focus] {
  @apply ring-2 ring-border-strong;
}
</style>
