<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({ maxFiles: 100, directory: true });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div {...s.Dropzone({
    base: "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-surface px-4 py-6 text-center transition-colors duration-fast ease-decelerate",
    dragging: "border-primary bg-surface-raised",
    focused: "ring-2 ring-border-strong",
    disabled: "cursor-not-allowed opacity-50",
  })}>
    <span class="i-lucide-upload text-muted" aria-hidden="true"></span>
    <span {...s.Label({ base: "type-label" })}>Upload directory</span>
    <span class="type-caption text-muted">All files and subdirectories will be included</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: "mt-2 flex flex-col gap-1" })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: "flex items-center justify-between gap-2 rounded-md border bg-surface-raised px-2 py-1" })}>
        <span {...s.ItemName(row, { base: "min-w-0 flex-1 truncate type-body" })}>{s.getItemPathText(row) ?? row.value}</span>
        <span class="shrink-0 type-caption text-muted tabular-nums">{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: "shrink-0 ghost icon s-sm" })}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>

  <div class="mt-1 flex justify-end">
    <button {...s.ClearTrigger({ base: "ghost s-sm" })}>Clear</button>
  </div>
</div>
