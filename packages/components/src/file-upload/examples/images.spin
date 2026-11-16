<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const machine = fileUpload({
    multiple: true,
    accept: "image/*",
    value: [
      { name: "hero-banner.png", size: 512000, type: "image/png" },
      { name: "avatar-preview.webp", size: 84200, type: "image/webp" },
    ],
  });
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div
    class={["flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-surface px-4 py-5 text-center transition-colors duration-fast ease-decelerate", { "border-primary bg-surface-raised": machine.dragging }]}
    {...machine.getDropzoneProps()}
  >
    <span class="i-lucide-image-plus icon-lg text-primary" aria-hidden="true"></span>
    <span class="type-label" {...machine.getLabelProps()}>Upload gallery images</span>
    <span class="type-caption text-muted">PNG, JPG, WEBP, or SVG</span>
  </div>

  <input {...machine.getHiddenInputProps()} />

  <div class="mt-2 grid grid-cols-2 gap-2" {...machine.getItemGroupProps()}>
    <template for={machine.getAcceptedRows()} as={row} key={row.value}>
      <div class="flex items-center justify-between gap-2 rounded-lg border bg-surface-raised p-2" {...machine.getItemProps(row)}>
        <span class="i-lucide-image shrink-0 text-primary" aria-hidden="true"></span>
        <div class="min-w-0 flex-1">
          <span class="block truncate type-body-emphasized" {...machine.getItemNameProps(row)}>{row.value}</span>
          <span class="block type-caption text-muted tabular-nums">{machine.getItemSizeText(row)}</span>
        </div>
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
</style>
