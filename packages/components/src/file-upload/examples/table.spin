<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const machine = fileUpload({
    multiple: true,
    value: [
      { name: "release-notes.md", size: 4200, type: "text/markdown" },
      { name: "bundle-stats.json", size: 128400, type: "application/json" },
      { name: "schema.sql", size: 15800, type: "application/sql" },
    ],
  });
</script>

<div class="w-full" {...machine.getRootProps()}>
  <div class="mb-2 flex items-center justify-between">
    <div
      class={["inline-flex cursor-pointer items-center gap-2 rounded-md border bg-surface-raised px-3 py-1 type-label hover:bg-surface", { "border-primary": machine.dragging }]}
      {...machine.getDropzoneProps()}
    >
      <span class="i-lucide-plus type-caption" aria-hidden="true"></span>
      <span {...machine.getLabelProps()}>Upload Artifacts</span>
    </div>
    <button class="secondary s-sm" {...machine.getClearTriggerProps()}>Clear all</button>
  </div>

  <input {...machine.getHiddenInputProps()} />

  <div class="overflow-hidden rounded-lg border bg-surface-raised" {...machine.getItemGroupProps()}>
    <template for={machine.getAcceptedRows()} as={row} key={row.value}>
      <div class="flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0" {...machine.getItemProps(row)}>
        <span class="min-w-0 flex-1 truncate type-body-emphasized" {...machine.getItemNameProps(row)}>{row.value}</span>
        <span class="shrink-0 type-code text-muted tabular-nums">{machine.getItemSizeText(row)}</span>
        <button class="ghost icon s-sm" {...machine.getItemDeleteTriggerProps(row)}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>

<style>
[data-part="dropzone"][data-dragging] {
  @apply border-primary;
}
</style>
