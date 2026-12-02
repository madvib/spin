<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({ multiple: true, maxFiles: 5 });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div {...s.Dropzone({
    base: "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-surface px-4 py-6 text-center transition-colors duration-fast ease-decelerate",
    dragging: "border-primary bg-surface-raised",
    focused: "ring-2 ring-border-strong",
    disabled: "cursor-not-allowed opacity-50",
  })}>
    <span class="i-lucide-upload-cloud icon-lg text-muted" aria-hidden="true"></span>
    <span {...s.Label({ base: "type-label" })}>Drop files here or click to browse</span>
    <span class="type-caption text-muted">Up to 5 files supported</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: "mt-2 flex flex-col gap-1" })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: "flex items-center justify-between gap-2 rounded-md border bg-surface-raised px-3 py-1" })}>
        <span {...s.ItemName(row, { base: "min-w-0 flex-1 truncate type-body" })}>{row.value}</span>
        <span class="shrink-0 type-caption text-muted tabular-nums">{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: "ghost icon s-sm" })}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>

  <div class="mt-1 flex justify-end">
    <button {...s.ClearTrigger({ base: "ghost s-sm" })}>Clear</button>
  </div>
</div>
